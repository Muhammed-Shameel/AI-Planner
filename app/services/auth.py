from passlib.context import CryptContext
from jose import jwt
from datetime import datetime, timedelta
from fastapi.security import HTTPBearer

security = HTTPBearer()
# 🔐 Secret key (keep safe)
SECRET_KEY = "0b@kaZSecret"
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


# 🔹 Hash password
def hash_password(password: str):
    password = password[:72] 
    return pwd_context.hash(password)


# 🔹 Verify password
def verify_password(plain_password, hashed_password):
    plain_password = plain_password[:72]  
    return pwd_context.verify(plain_password, hashed_password)


# 🔹 Create JWT token
def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.utcnow() + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)

    to_encode.update({"exp": expire})

    token = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return token