from datetime import datetime, timezone

from pydantic import BaseModel, Field, field_serializer, model_validator


class ResearchRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=500, description="Research topic or question")
    limit: int = Field(default=8, ge=2, le=20)
    start_year: int | None = None
    end_year: int | None = None
    sort_by_recent: bool = False

    @model_validator(mode="after")
    def validate_year_range(self) -> "ResearchRequest":
        current_year = datetime.now().year
        if any(year is not None and not 1900 <= year <= current_year for year in (self.start_year, self.end_year)):
            raise ValueError(f"Publication years must be between 1900 and {current_year}")
        if self.start_year is not None and self.end_year is not None and self.start_year > self.end_year:
            raise ValueError("start_year must not be later than end_year")
        return self


class Paper(BaseModel):
    paper_id: str | None = None
    title: str
    authors: list[str]
    summary: str
    year: int | None = None
    url: str | None = None
    citation_count: int | None = None
    source: str | None = None
    venue: str | None = None


class ResearchResponse(BaseModel):
    review: str
    papers: list[Paper]
    fallback_message: str | None = None
    is_guest: bool = False


class UserResponse(BaseModel):
    id: int
    email: str
    full_name: str | None = None

    class Config:
        from_attributes = True


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class SavedResearchCreate(BaseModel):
    query: str = Field(..., min_length=1, max_length=500)
    review_text: str = Field(..., max_length=100_000)
    papers: list[Paper] = Field(default_factory=list, max_length=100)


class SavedResearchSummary(BaseModel):
    id: int
    query: str
    created_at: datetime
    paper_count: int
    review_excerpt: str


class SavedResearchResponse(SavedResearchSummary):
    review_text: str
    papers: list[Paper]


class SearchHistoryCreate(BaseModel):
    query: str = Field(..., min_length=1, max_length=500)
    results_count: int = Field(default=0, ge=0)


class SearchHistoryResponse(BaseModel):
    id: int
    query: str
    results_count: int
    timestamp: datetime

    @field_serializer("timestamp")
    def serialize_timestamp(self, value: datetime) -> str:
        normalized = value.replace(tzinfo=timezone.utc) if value.tzinfo is None else value.astimezone(timezone.utc)
        return normalized.isoformat().replace("+00:00", "Z")

    class Config:
        from_attributes = True
