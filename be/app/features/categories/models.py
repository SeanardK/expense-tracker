from datetime import datetime

from sqlalchemy import DateTime, ForeignKey, Index, String, func, text
from sqlalchemy.orm import Mapped, mapped_column

from app.shared.db import Base

predefined_categories = [
    ("Food", "#E07A3F"),
    ("Transport", "#3E8FB0"),
    ("Entertainment", "#B0578D"),
    ("Utilities", "#C9A227"),
    ("Health", "#4F9D69"),
    ("Other", "#8A8F98"),
]


class Category(Base):
    __tablename__ = "categories"
    __table_args__ = (Index("categories_user_name", "user_id", text("lower(name)"), unique=True),)

    id: Mapped[int] = mapped_column(primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"))
    name: Mapped[str] = mapped_column(String(100))
    color: Mapped[str] = mapped_column(String(7))
    is_predefined: Mapped[bool] = mapped_column(default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
