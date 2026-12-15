from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

from app.core.config import settings

_engine_kwargs = {}
if not settings.database_url.startswith("sqlite"):
    # Evita errores por conexiones SSL inactivas cerradas en Neon/Supabase serverless
    _engine_kwargs = {"pool_pre_ping": True, "pool_recycle": 300}

engine = create_engine(settings.database_url, **_engine_kwargs)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
