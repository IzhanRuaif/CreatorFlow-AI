import os
from dotenv import load_dotenv
from sqlalchemy import Column, Integer, String, Text, ForeignKey, create_engine, DateTime, func
from sqlalchemy.orm import declarative_base, Session

load_dotenv()
engine = create_engine(os.getenv("DATABASE_URL", "sqlite:///creatorflow.db"), pool_pre_ping=True)
Base = declarative_base()


class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True)
    name = Column(String(80), nullable=False)
    email = Column(String(254), unique=True, nullable=False)
    password = Column(Text, nullable=False)


class Document(Base):
    __tablename__ = "documents"
    id = Column(String(32), primary_key=True)
    owner = Column(ForeignKey("users.id"), index=True, nullable=False)
    name = Column(Text, nullable=False)
    created = Column(DateTime, server_default=func.now())


class Entry(Base):
    __tablename__ = "history"
    id = Column(Integer, primary_key=True)
    owner = Column(ForeignKey("users.id"), index=True, nullable=False)
    document = Column(ForeignKey("documents.id"))
    kind = Column(Text, nullable=False)
    prompt = Column(Text, nullable=False)
    result = Column(Text, nullable=False)
    created = Column(DateTime, server_default=func.now())


def session():
    with Session(engine) as db:
        yield db
