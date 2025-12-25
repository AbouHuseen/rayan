from fastapi import FastAPI, APIRouter, HTTPException, Request, Header
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict
import uuid
from datetime import datetime, timezone, timedelta
import requests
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

# Logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ========================
# Pydantic Models
# ========================

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    created_at: str

class UserSession(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    session_token: str
    expires_at: str
    created_at: str

class Service(BaseModel):
    model_config = ConfigDict(extra="ignore")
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
    model_config = ConfigDict(extra="ignore")
    booking_id: str
    user_id: str
    service_id: str
    status: str
    scheduled_date: str
    address: str
    phone: str
    notes: Optional[str] = None
    payment_status: str = "pending"
    created_at: str
    updated_at: str

class PaymentTransaction(BaseModel):
    model_config = ConfigDict(extra="ignore")
    transaction_id: str
    booking_id: str
    user_id: str
    session_id: Optional[str] = None
    amount: float
    currency: str
    status: str
    payment_status: str
    created_at: str

class ReviewCreate(BaseModel):
    booking_id: str
    rating: int
    comment: Optional[str] = None

class Review(BaseModel):
    model_config = ConfigDict(extra="ignore")
    review_id: str
    booking_id: str
    user_id: str
    rating: int
    comment: Optional[str] = None
    created_at: str

# ========================
# Auth Helper
# ========================

async def get_current_user(request: Request, authorization: Optional[str] = Header(None)) -> User:
    # Check cookie first
    session_token = request.cookies.get("session_token")
    
    # Fallback to Authorization header
    if not session_token and authorization:
        if authorization.startswith("Bearer "):
            session_token = authorization.replace("Bearer ", "")
    
    if not session_token:
        raise HTTPException(status_code=401, detail="غير مصرح")
    
    # Get session from database
    session_doc = await db.user_sessions.find_one({"session_token": session_token}, {"_id": 0})
    if not session_doc:
        raise HTTPException(status_code=401, detail="جلسة غير صالحة")
    
    # Check expiry
    expires_at = datetime.fromisoformat(session_doc["expires_at"])
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=401, detail="انتهت صلاحية الجلسة")
    
    # Get user
    user_doc = await db.users.find_one({"user_id": session_doc["user_id"]}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=404, detail="المستخدم غير موجود")
    
    return User(**user_doc)

# ========================
# Auth Routes
# ========================

@api_router.post("/auth/session")
async def create_session(request: Request):
    body = await request.json()
    session_id = body.get("session_id")
    
    if not session_id:
        raise HTTPException(status_code=400, detail="session_id مطلوب")
    
    # Get session data from Emergent Auth
    try:
        response = requests.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": session_id}
        )
        response.raise_for_status()
        data = response.json()
    except Exception as e:
        logger.error(f"Error fetching session data: {e}")
        raise HTTPException(status_code=400, detail="فشل في الحصول على بيانات الجلسة")
    
    # Generate custom user_id
    user_id = f"user_{uuid.uuid4().hex[:12]}"
    
    # Check if user exists by email
    existing_user = await db.users.find_one({"email": data["email"]}, {"_id": 0})
    
    if existing_user:
        user_id = existing_user["user_id"]
        # Update user info
        await db.users.update_one(
            {"user_id": user_id},
            {"$set": {
                "name": data["name"],
                "picture": data.get("picture")
            }}
        )
    else:
        # Create new user
        user_doc = {
            "user_id": user_id,
            "email": data["email"],
            "name": data["name"],
            "picture": data.get("picture"),
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.users.insert_one(user_doc)
    
    # Store session
    session_token = data["session_token"]
    expires_at = datetime.now(timezone.utc) + timedelta(days=7)
    session_doc = {
        "user_id": user_id,
        "session_token": session_token,
        "expires_at": expires_at.isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.user_sessions.insert_one(session_doc)
    
    # Get user data
    user_doc = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    
    response = JSONResponse(content={"user": user_doc})
    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=7*24*60*60,
        path="/"
    )
    
    return response

@api_router.get("/auth/me")
async def get_me(request: Request, authorization: Optional[str] = Header(None)):
    user = await get_current_user(request, authorization)
    return user

@api_router.post("/auth/logout")
async def logout(request: Request):
    session_token = request.cookies.get("session_token")
    
    if session_token:
        await db.user_sessions.delete_one({"session_token": session_token})
    
    response = JSONResponse(content={"message": "تم تسجيل الخروج بنجاح"})
    response.delete_cookie(key="session_token", path="/")
    return response

# ========================
# Services Routes
# ========================

@api_router.get("/services", response_model=List[Service])
async def get_services():
    services = await db.services.find({}, {"_id": 0}).to_list(100)
    return services

@api_router.get("/services/{service_id}", response_model=Service)
async def get_service(service_id: str):
    service = await db.services.find_one({"service_id": service_id}, {"_id": 0})
    if not service:
        raise HTTPException(status_code=404, detail="الخدمة غير موجودة")
    return service

# ========================
# Bookings Routes
# ========================

@api_router.post("/bookings", response_model=Booking)
async def create_booking(booking_data: BookingCreate, request: Request, authorization: Optional[str] = Header(None)):
    user = await get_current_user(request, authorization)
    
    # Verify service exists
    service = await db.services.find_one({"service_id": booking_data.service_id}, {"_id": 0})
    if not service:
        raise HTTPException(status_code=404, detail="الخدمة غير موجودة")
    
    booking_id = f"booking_{uuid.uuid4().hex[:12]}"
    now = datetime.now(timezone.utc).isoformat()
    
    booking_doc = {
        "booking_id": booking_id,
        "user_id": user.user_id,
        "service_id": booking_data.service_id,
        "status": "pending",
        "scheduled_date": booking_data.scheduled_date,
        "address": booking_data.address,
        "phone": booking_data.phone,
        "notes": booking_data.notes,
        "payment_status": "pending",
        "created_at": now,
        "updated_at": now
    }
    
    await db.bookings.insert_one(booking_doc)
    return Booking(**booking_doc)

@api_router.get("/bookings", response_model=List[Booking])
async def get_user_bookings(request: Request, authorization: Optional[str] = Header(None)):
    user = await get_current_user(request, authorization)
    bookings = await db.bookings.find({"user_id": user.user_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return bookings

@api_router.get("/bookings/{booking_id}", response_model=Booking)
async def get_booking(booking_id: str, request: Request, authorization: Optional[str] = Header(None)):
    user = await get_current_user(request, authorization)
    booking = await db.bookings.find_one({"booking_id": booking_id, "user_id": user.user_id}, {"_id": 0})
    if not booking:
        raise HTTPException(status_code=404, detail="الحجز غير موجود")
    return booking

# ========================
# Payment Routes
# ========================

@api_router.post("/payments/checkout/session")
async def create_checkout_session(request: Request, authorization: Optional[str] = Header(None)):
    user = await get_current_user(request, authorization)
    body = await request.json()
    
    booking_id = body.get("booking_id")
    origin_url = body.get("origin_url")
    
    if not booking_id or not origin_url:
        raise HTTPException(status_code=400, detail="booking_id و origin_url مطلوبان")
    
    # Get booking
    booking = await db.bookings.find_one({"booking_id": booking_id, "user_id": user.user_id}, {"_id": 0})
    if not booking:
        raise HTTPException(status_code=404, detail="الحجز غير موجود")
    
    # Get service to get price
    service = await db.services.find_one({"service_id": booking["service_id"]}, {"_id": 0})
    if not service:
        raise HTTPException(status_code=404, detail="الخدمة غير موجودة")
    
    amount = float(service["price"])
    currency = "usd"
    
    # Build URLs
    success_url = f"{origin_url}/payment-success?session_id={{CHECKOUT_SESSION_ID}}"
    cancel_url = f"{origin_url}/payment-cancel"
    
    # Create Stripe checkout
    api_key = os.environ.get('STRIPE_API_KEY')
    host_url = origin_url
    webhook_url = f"{host_url}/api/webhook/stripe"
    stripe_checkout = StripeCheckout(api_key=api_key, webhook_url=webhook_url)
    
    checkout_request = CheckoutSessionRequest(
        amount=amount,
        currency=currency,
        success_url=success_url,
        cancel_url=cancel_url,
        metadata={"booking_id": booking_id, "user_id": user.user_id}
    )
    
    session = await stripe_checkout.create_checkout_session(checkout_request)
    
    # Create payment transaction
    transaction_id = f"txn_{uuid.uuid4().hex[:12]}"
    transaction_doc = {
        "transaction_id": transaction_id,
        "booking_id": booking_id,
        "user_id": user.user_id,
        "session_id": session.session_id,
        "amount": amount,
        "currency": currency,
        "status": "pending",
        "payment_status": "pending",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.payment_transactions.insert_one(transaction_doc)
    
    return {"url": session.url, "session_id": session.session_id}

@api_router.get("/payments/checkout/status/{session_id}")
async def get_checkout_status(session_id: str, request: Request, authorization: Optional[str] = Header(None)):
    user = await get_current_user(request, authorization)
    
    # Check if already processed
    transaction = await db.payment_transactions.find_one({"session_id": session_id}, {"_id": 0})
    if not transaction:
        raise HTTPException(status_code=404, detail="معاملة غير موجودة")
    
    # If already paid, return immediately
    if transaction["payment_status"] == "paid":
        return {"payment_status": "paid", "status": "complete"}
    
    # Get status from Stripe
    api_key = os.environ.get('STRIPE_API_KEY')
    stripe_checkout = StripeCheckout(api_key=api_key, webhook_url="")
    
    try:
        checkout_status = await stripe_checkout.get_checkout_status(session_id)
        
        # Update transaction only once
        if checkout_status.payment_status == "paid" and transaction["payment_status"] != "paid":
            await db.payment_transactions.update_one(
                {"session_id": session_id, "payment_status": {"$ne": "paid"}},
                {"$set": {"status": checkout_status.status, "payment_status": checkout_status.payment_status}}
            )
            
            # Update booking
            await db.bookings.update_one(
                {"booking_id": transaction["booking_id"]},
                {"$set": {"payment_status": "paid", "status": "confirmed", "updated_at": datetime.now(timezone.utc).isoformat()}}
            )
        
        return {"payment_status": checkout_status.payment_status, "status": checkout_status.status}
    except Exception as e:
        logger.error(f"Error checking payment status: {e}")
        raise HTTPException(status_code=500, detail="خطأ في التحقق من حالة الدفع")

@api_router.post("/webhook/stripe")
async def stripe_webhook(request: Request):
    body = await request.body()
    signature = request.headers.get("Stripe-Signature")
    
    api_key = os.environ.get('STRIPE_API_KEY')
    stripe_checkout = StripeCheckout(api_key=api_key, webhook_url="")
    
    try:
        webhook_response = await stripe_checkout.handle_webhook(body, signature)
        logger.info(f"Webhook event: {webhook_response.event_type}")
        
        if webhook_response.payment_status == "paid":
            # Update transaction
            await db.payment_transactions.update_one(
                {"session_id": webhook_response.session_id},
                {"$set": {"payment_status": "paid", "status": "complete"}}
            )
            
            # Get transaction to update booking
            transaction = await db.payment_transactions.find_one({"session_id": webhook_response.session_id}, {"_id": 0})
            if transaction:
                await db.bookings.update_one(
                    {"booking_id": transaction["booking_id"]},
                    {"$set": {"payment_status": "paid", "status": "confirmed", "updated_at": datetime.now(timezone.utc).isoformat()}}
                )
        
        return {"status": "success"}
    except Exception as e:
        logger.error(f"Webhook error: {e}")
        raise HTTPException(status_code=400, detail="خطأ في معالجة webhook")

# ========================
# Reviews Routes
# ========================

@api_router.post("/reviews", response_model=Review)
async def create_review(review_data: ReviewCreate, request: Request, authorization: Optional[str] = Header(None)):
    user = await get_current_user(request, authorization)
    
    # Verify booking exists and belongs to user
    booking = await db.bookings.find_one({"booking_id": review_data.booking_id, "user_id": user.user_id}, {"_id": 0})
    if not booking:
        raise HTTPException(status_code=404, detail="الحجز غير موجود")
    
    # Check if review already exists
    existing_review = await db.reviews.find_one({"booking_id": review_data.booking_id})
    if existing_review:
        raise HTTPException(status_code=400, detail="تم إضافة تقييم لهذا الحجز مسبقاً")
    
    review_id = f"review_{uuid.uuid4().hex[:12]}"
    review_doc = {
        "review_id": review_id,
        "booking_id": review_data.booking_id,
        "user_id": user.user_id,
        "rating": review_data.rating,
        "comment": review_data.comment,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.reviews.insert_one(review_doc)
    return Review(**review_doc)

@api_router.get("/bookings/{booking_id}/reviews", response_model=List[Review])
async def get_booking_reviews(booking_id: str):
    reviews = await db.reviews.find({"booking_id": booking_id}, {"_id": 0}).to_list(100)
    return reviews

# ========================
# Admin Routes
# ========================

@api_router.get("/admin/bookings", response_model=List[Booking])
async def get_all_bookings(request: Request, authorization: Optional[str] = Header(None)):
    # Simple admin check - in production, add proper role checking
    user = await get_current_user(request, authorization)
    bookings = await db.bookings.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return bookings

@api_router.put("/admin/bookings/{booking_id}")
async def update_booking_status(booking_id: str, request: Request, authorization: Optional[str] = Header(None)):
    user = await get_current_user(request, authorization)
    body = await request.json()
    status = body.get("status")
    
    if not status:
        raise HTTPException(status_code=400, detail="status مطلوب")
    
    result = await db.bookings.update_one(
        {"booking_id": booking_id},
        {"$set": {"status": status, "updated_at": datetime.now(timezone.utc).isoformat()}}
    )
    
    if result.modified_count == 0:
        raise HTTPException(status_code=404, detail="الحجز غير موجود")
    
    return {"message": "تم تحديث الحالة بنجاح"}

# ========================
# Initialize Services Data
# ========================

@app.on_event("startup")
async def initialize_services():
    # Check if services already exist
    count = await db.services.count_documents({})
    if count == 0:
        services_data = [
            {
                "service_id": "service_plumber",
                "name_ar": "سباكة",
                "name_en": "Plumbing",
                "description_ar": "خدمات السباكة المنزلية والتجارية - إصلاح التسريبات، تركيب الأنابيب، صيانة الحمامات والمطابخ",
                "description_en": "Home and commercial plumbing services - leak repair, pipe installation, bathroom and kitchen maintenance",
                "price": 50.0,
                "icon": "wrench",
                "category": "home"
            },
            {
                "service_id": "service_electrician",
                "name_ar": "كهرباء",
                "name_en": "Electrical",
                "description_ar": "خدمات الكهرباء - إصلاح الأعطال، تركيب الإضاءة، صيانة الأسلاك والمفاتيح",
                "description_en": "Electrical services - fault repair, lighting installation, wire and switch maintenance",
                "price": 60.0,
                "icon": "zap",
                "category": "home"
            },
            {
                "service_id": "service_painter",
                "name_ar": "دهان",
                "name_en": "Painting",
                "description_ar": "خدمات الدهان والديكور - دهان الجدران، الأسقف، الأبواب والنوافذ",
                "description_en": "Painting and decoration services - wall, ceiling, door and window painting",
                "price": 70.0,
                "icon": "paintbrush",
                "category": "home"
            },
            {
                "service_id": "service_moving",
                "name_ar": "نقل أثاث",
                "name_en": "Moving",
                "description_ar": "خدمات نقل الأثاث المنزلي والمكتبي - نقل آمن واحترافي",
                "description_en": "Home and office furniture moving services - safe and professional moving",
                "price": 100.0,
                "icon": "truck",
                "category": "moving"
            },
            {
                "service_id": "service_maintenance",
                "name_ar": "صيانة عامة",
                "name_en": "General Maintenance",
                "description_ar": "خدمات الصيانة العامة - إصلاح الأثاث، الأبواب، النوافذ وصيانة المنزل",
                "description_en": "General maintenance services - furniture repair, doors, windows and home maintenance",
                "price": 45.0,
                "icon": "settings",
                "category": "home"
            },
            {
                "service_id": "service_cleaning",
                "name_ar": "تنظيف",
                "name_en": "Cleaning",
                "description_ar": "خدمات التنظيف المنزلي والمكتبي - تنظيف شامل ومتخصص",
                "description_en": "Home and office cleaning services - comprehensive and specialized cleaning",
                "price": 40.0,
                "icon": "sparkles",
                "category": "home"
            }
        ]
        await db.services.insert_many(services_data)
        logger.info("Services initialized")

# Include router
app.include_router(api_router)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()