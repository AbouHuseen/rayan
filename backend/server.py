from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Header
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import httpx
from emergentintegrations.payments.stripe.checkout import StripeCheckout, CheckoutSessionResponse, CheckoutStatusResponse, CheckoutSessionRequest

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# ==================== MODELS ====================

class User(BaseModel):
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    created_at: datetime

class SessionCreate(BaseModel):
    session_id: str

class Service(BaseModel):
    service_id: str
    name_ar: str
    name_en: str
    description_ar: str
    description_en: str
    price: float
    icon: str
    category: str

class BookingCreate(BaseModel):
    service_id: str
    scheduled_date: str
    address: str
    phone: str
    notes: Optional[str] = None

class Booking(BaseModel):
    booking_id: str
    user_id: str
    service_id: str
    status: str
    scheduled_date: str
    address: str
    phone: str
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime

class ReviewCreate(BaseModel):
    rating: int
    comment: str

class Review(BaseModel):
    review_id: str
    booking_id: str
    user_id: str
    rating: int
    comment: str
    created_at: datetime

class PaymentCheckoutRequest(BaseModel):
    booking_id: str
    host_url: str

# ==================== AUTH ENDPOINTS ====================

async def get_session_token_from_request(request: Request) -> Optional[str]:
    """Extract session token from cookie or Authorization header"""
    session_token = request.cookies.get("session_token")
    if not session_token:
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            session_token = auth_header.split(" ")[1]
    return session_token

async def get_current_user(request: Request) -> User:
    """Get current user from session token"""
    session_token = await get_session_token_from_request(request)
    if not session_token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    session_doc = await db.user_sessions.find_one({"session_token": session_token}, {"_id": 0})
    if not session_doc:
        raise HTTPException(status_code=401, detail="Invalid session")
    
    expires_at = session_doc["expires_at"]
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=401, detail="Session expired")
    
    user_doc = await db.users.find_one({"user_id": session_doc["user_id"]}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found")
    
    if isinstance(user_doc["created_at"], str):
        user_doc["created_at"] = datetime.fromisoformat(user_doc["created_at"])
    
    return User(**user_doc)

@api_router.post("/auth/session")
async def create_session(data: SessionCreate, response: Response):
    """Process session_id from Google OAuth"""
    try:
        async with httpx.AsyncClient() as client:
            resp = await client.get(
                "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
                headers={"X-Session-ID": data.session_id},
                timeout=10.0
            )
            if resp.status_code != 200:
                raise HTTPException(status_code=401, detail="Invalid session_id")
            
            session_data = resp.json()
        
        # Check if user exists
        existing_user = await db.users.find_one({"email": session_data["email"]}, {"_id": 0})
        
        if existing_user:
            user_id = existing_user["user_id"]
            # Update user info
            await db.users.update_one(
                {"user_id": user_id},
                {"$set": {
                    "name": session_data["name"],
                    "picture": session_data.get("picture")
                }}
            )
        else:
            # Create new user
            user_id = f"user_{uuid.uuid4().hex[:12]}"
            user_doc = {
                "user_id": user_id,
                "email": session_data["email"],
                "name": session_data["name"],
                "picture": session_data.get("picture"),
                "created_at": datetime.now(timezone.utc).isoformat()
            }
            await db.users.insert_one(user_doc)
        
        # Store session
        session_token = session_data["session_token"]
        expires_at = datetime.now(timezone.utc) + timedelta(days=7)
        
        await db.user_sessions.insert_one({
            "user_id": user_id,
            "session_token": session_token,
            "expires_at": expires_at.isoformat(),
            "created_at": datetime.now(timezone.utc).isoformat()
        })
        
        # Set httpOnly cookie
        response.set_cookie(
            key="session_token",
            value=session_token,
            httponly=True,
            secure=True,
            samesite="none",
            max_age=7*24*60*60,
            path="/"
        )
        
        user_doc = await db.users.find_one({"user_id": user_id}, {"_id": 0})
        if isinstance(user_doc["created_at"], str):
            user_doc["created_at"] = datetime.fromisoformat(user_doc["created_at"])
        
        return User(**user_doc)
    
    except httpx.HTTPError as e:
        raise HTTPException(status_code=500, detail="Failed to authenticate")

@api_router.get("/auth/me")
async def get_me(request: Request):
    """Get current user info"""
    user = await get_current_user(request)
    return user

@api_router.post("/auth/logout")
async def logout(request: Request, response: Response):
    """Logout user"""
    session_token = await get_session_token_from_request(request)
    if session_token:
        await db.user_sessions.delete_one({"session_token": session_token})
    
    response.delete_cookie(key="session_token", path="/")
    return {"message": "Logged out"}

# ==================== SERVICES ENDPOINTS ====================

@api_router.get("/services", response_model=List[Service])
async def get_services():
    """Get all services"""
    services = await db.services.find({}, {"_id": 0}).to_list(100)
    return services

@api_router.get("/services/{service_id}", response_model=Service)
async def get_service(service_id: str):
    """Get service by ID"""
    service = await db.services.find_one({"service_id": service_id}, {"_id": 0})
    if not service:
        raise HTTPException(status_code=404, detail="Service not found")
    return service

# ==================== BOOKINGS ENDPOINTS ====================

@api_router.post("/bookings", response_model=Booking)
async def create_booking(booking_data: BookingCreate, request: Request):
    """Create a new booking"""
    user = await get_current_user(request)
    
    booking_id = f"booking_{uuid.uuid4().hex[:12]}"
    now = datetime.now(timezone.utc)
    
    booking_doc = {
        "booking_id": booking_id,
        "user_id": user.user_id,
        "service_id": booking_data.service_id,
        "status": "pending_payment",
        "scheduled_date": booking_data.scheduled_date,
        "address": booking_data.address,
        "phone": booking_data.phone,
        "notes": booking_data.notes,
        "created_at": now.isoformat(),
        "updated_at": now.isoformat()
    }
    
    await db.bookings.insert_one(booking_doc)
    
    booking_doc["created_at"] = now
    booking_doc["updated_at"] = now
    return Booking(**booking_doc)

@api_router.get("/bookings", response_model=List[Booking])
async def get_user_bookings(request: Request):
    """Get all bookings for current user"""
    user = await get_current_user(request)
    
    bookings = await db.bookings.find({"user_id": user.user_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    
    for booking in bookings:
        if isinstance(booking["created_at"], str):
            booking["created_at"] = datetime.fromisoformat(booking["created_at"])
        if isinstance(booking["updated_at"], str):
            booking["updated_at"] = datetime.fromisoformat(booking["updated_at"])
    
    return bookings

@api_router.get("/bookings/{booking_id}", response_model=Booking)
async def get_booking(booking_id: str, request: Request):
    """Get booking by ID"""
    user = await get_current_user(request)
    
    booking = await db.bookings.find_one({"booking_id": booking_id, "user_id": user.user_id}, {"_id": 0})
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    
    if isinstance(booking["created_at"], str):
        booking["created_at"] = datetime.fromisoformat(booking["created_at"])
    if isinstance(booking["updated_at"], str):
        booking["updated_at"] = datetime.fromisoformat(booking["updated_at"])
    
    return Booking(**booking)

# ==================== PAYMENT ENDPOINTS ====================

@api_router.post("/payments/checkout/session")
async def create_checkout_session(payment_data: PaymentCheckoutRequest, request: Request):
    """Create Stripe checkout session"""
    user = await get_current_user(request)
    
    # Get booking
    booking = await db.bookings.find_one(
        {"booking_id": payment_data.booking_id, "user_id": user.user_id},
        {"_id": 0}
    )
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    
    # Get service
    service = await db.services.find_one({"service_id": booking["service_id"]}, {"_id": 0})
    if not service:
        raise HTTPException(status_code=404, detail="Service not found")
    
    # Initialize Stripe
    api_key = os.environ.get("STRIPE_API_KEY")
    webhook_url = f"{payment_data.host_url}/api/webhook/stripe"
    stripe_checkout = StripeCheckout(api_key=api_key, webhook_url=webhook_url)
    
    # Create checkout session
    success_url = f"{payment_data.host_url}/payment-success?session_id={{CHECKOUT_SESSION_ID}}"
    cancel_url = f"{payment_data.host_url}/payment-cancel"
    
    checkout_request = CheckoutSessionRequest(
        amount=service["price"],
        currency="usd",
        success_url=success_url,
        cancel_url=cancel_url,
        metadata={
            "booking_id": payment_data.booking_id,
            "user_id": user.user_id,
            "service_id": service["service_id"]
        }
    )
    
    session: CheckoutSessionResponse = await stripe_checkout.create_checkout_session(checkout_request)
    
    # Store transaction
    transaction_id = f"txn_{uuid.uuid4().hex[:12]}"
    await db.payment_transactions.insert_one({
        "transaction_id": transaction_id,
        "booking_id": payment_data.booking_id,
        "user_id": user.user_id,
        "session_id": session.session_id,
        "amount": service["price"],
        "currency": "usd",
        "status": "pending",
        "payment_status": "pending",
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    return {"url": session.url, "session_id": session.session_id}

@api_router.get("/payments/checkout/status/{session_id}")
async def get_checkout_status(session_id: str, request: Request):
    """Get checkout session status"""
    user = await get_current_user(request)
    
    # Check transaction
    transaction = await db.payment_transactions.find_one({"session_id": session_id, "user_id": user.user_id}, {"_id": 0})
    if not transaction:
        raise HTTPException(status_code=404, detail="Transaction not found")
    
    # If already paid, return immediately
    if transaction.get("payment_status") == "paid":
        return {
            "status": "complete",
            "payment_status": "paid",
            "booking_id": transaction["booking_id"]
        }
    
    # Check with Stripe
    api_key = os.environ.get("STRIPE_API_KEY")
    webhook_url = f"{request.base_url}api/webhook/stripe"
    stripe_checkout = StripeCheckout(api_key=api_key, webhook_url=webhook_url)
    
    checkout_status: CheckoutStatusResponse = await stripe_checkout.get_checkout_status(session_id)
    
    # Update transaction only if paid and not already updated
    if checkout_status.payment_status == "paid" and transaction.get("payment_status") != "paid":
        await db.payment_transactions.update_one(
            {"session_id": session_id, "payment_status": {"$ne": "paid"}},
            {"$set": {
                "status": checkout_status.status,
                "payment_status": checkout_status.payment_status,
                "updated_at": datetime.now(timezone.utc).isoformat()
            }}
        )
        
        # Update booking status
        await db.bookings.update_one(
            {"booking_id": transaction["booking_id"]},
            {"$set": {
                "status": "confirmed",
                "updated_at": datetime.now(timezone.utc).isoformat()
            }}
        )
    
    return {
        "status": checkout_status.status,
        "payment_status": checkout_status.payment_status,
        "booking_id": transaction["booking_id"]
    }

@api_router.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    """Handle Stripe webhook"""
    body = await request.body()
    signature = request.headers.get("Stripe-Signature")
    
    api_key = os.environ.get("STRIPE_API_KEY")
    webhook_url = f"{request.base_url}api/webhook/stripe"
    stripe_checkout = StripeCheckout(api_key=api_key, webhook_url=webhook_url)
    
    try:
        webhook_response = await stripe_checkout.handle_webhook(body, signature)
        
        if webhook_response.payment_status == "paid":
            transaction = await db.payment_transactions.find_one(
                {"session_id": webhook_response.session_id, "payment_status": {"$ne": "paid"}},
                {"_id": 0}
            )
            
            if transaction:
                await db.payment_transactions.update_one(
                    {"session_id": webhook_response.session_id, "payment_status": {"$ne": "paid"}},
                    {"$set": {
                        "status": "complete",
                        "payment_status": "paid",
                        "updated_at": datetime.now(timezone.utc).isoformat()
                    }}
                )
                
                await db.bookings.update_one(
                    {"booking_id": transaction["booking_id"]},
                    {"$set": {
                        "status": "confirmed",
                        "updated_at": datetime.now(timezone.utc).isoformat()
                    }}
                )
        
        return {"received": True}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

# ==================== REVIEWS ENDPOINTS ====================

@api_router.post("/bookings/{booking_id}/reviews", response_model=Review)
async def create_review(booking_id: str, review_data: ReviewCreate, request: Request):
    """Create review for booking"""
    user = await get_current_user(request)
    
    # Check booking
    booking = await db.bookings.find_one(
        {"booking_id": booking_id, "user_id": user.user_id},
        {"_id": 0}
    )
    if not booking:
        raise HTTPException(status_code=404, detail="Booking not found")
    
    if booking["status"] != "completed":
        raise HTTPException(status_code=400, detail="Can only review completed bookings")
    
    # Check if review exists
    existing = await db.reviews.find_one({"booking_id": booking_id})
    if existing:
        raise HTTPException(status_code=400, detail="Review already exists")
    
    review_id = f"review_{uuid.uuid4().hex[:12]}"
    now = datetime.now(timezone.utc)
    
    review_doc = {
        "review_id": review_id,
        "booking_id": booking_id,
        "user_id": user.user_id,
        "rating": review_data.rating,
        "comment": review_data.comment,
        "created_at": now.isoformat()
    }
    
    await db.reviews.insert_one(review_doc)
    
    review_doc["created_at"] = now
    return Review(**review_doc)

@api_router.get("/bookings/{booking_id}/reviews")
async def get_booking_reviews(booking_id: str):
    """Get reviews for booking"""
    reviews = await db.reviews.find({"booking_id": booking_id}, {"_id": 0}).to_list(100)
    
    for review in reviews:
        if isinstance(review["created_at"], str):
            review["created_at"] = datetime.fromisoformat(review["created_at"])
    
    return reviews

# ==================== ADMIN ENDPOINTS ====================

@api_router.get("/admin/bookings")
async def get_all_bookings(request: Request):
    """Get all bookings (admin)"""
    user = await get_current_user(request)
    
    bookings = await db.bookings.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    
    for booking in bookings:
        if isinstance(booking["created_at"], str):
            booking["created_at"] = datetime.fromisoformat(booking["created_at"])
        if isinstance(booking["updated_at"], str):
            booking["updated_at"] = datetime.fromisoformat(booking["updated_at"])
    
    return bookings

@api_router.put("/admin/bookings/{booking_id}")
async def update_booking_status(booking_id: str, status: str, request: Request):
    """Update booking status (admin)"""
    user = await get_current_user(request)
    
    result = await db.bookings.update_one(
        {"booking_id": booking_id},
        {"$set": {
            "status": status,
            "updated_at": datetime.now(timezone.utc).isoformat()
        }}
    )
    
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Booking not found")
    
    return {"message": "Booking updated"}

# Include router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

@app.on_event("startup")
async def startup_db():
    # Initialize services if empty
    count = await db.services.count_documents({})
    if count == 0:
        services = [
            {
                "service_id": "service_plumber",
                "name_ar": "سباك",
                "name_en": "Plumber",
                "description_ar": "خدمات السباكة المتكاملة لمنزلك",
                "description_en": "Complete plumbing services for your home",
                "price": 50.0,
                "icon": "wrench",
                "category": "home"
            },
            {
                "service_id": "service_electrician",
                "name_ar": "كهربائي",
                "name_en": "Electrician",
                "description_ar": "خدمات الكهرباء والصيانة",
                "description_en": "Electrical and maintenance services",
                "price": 60.0,
                "icon": "zap",
                "category": "home"
            },
            {
                "service_id": "service_painter",
                "name_ar": "دهان",
                "name_en": "Painter",
                "description_ar": "خدمات الدهان والديكور",
                "description_en": "Painting and decoration services",
                "price": 80.0,
                "icon": "paintbrush",
                "category": "home"
            },
            {
                "service_id": "service_mover",
                "name_ar": "نقل",
                "name_en": "Moving",
                "description_ar": "خدمات النقل والشحن",
                "description_en": "Moving and transportation services",
                "price": 100.0,
                "icon": "truck",
                "category": "moving"
            },
            {
                "service_id": "service_maintenance",
                "name_ar": "صيانة",
                "name_en": "Maintenance",
                "description_ar": "خدمات الصيانة العامة",
                "description_en": "General maintenance services",
                "price": 40.0,
                "icon": "settings",
                "category": "home"
            }
        ]
        await db.services.insert_many(services)