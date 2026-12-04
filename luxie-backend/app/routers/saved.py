import json
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import SavedResearch, User
from ..schemas import SavedResearchCreate, SavedResearchResponse, SavedResearchSummary
from .auth import get_current_user

router = APIRouter(prefix="/api/saved", tags=["saved"])


def _to_response(item: SavedResearch) -> SavedResearchResponse:
    summary = _to_summary(item)
    return SavedResearchResponse(
        id=summary.id,
        query=summary.query,
        created_at=summary.created_at,
        paper_count=summary.paper_count,
        review_excerpt=summary.review_excerpt,
        review_text=item.review_text,
        papers=json.loads(item.papers_json),
    )


def _to_summary(item: SavedResearch) -> SavedResearchSummary:
    excerpt = " ".join(item.review_text.split())
    if len(excerpt) > 240:
        excerpt = excerpt[:237].rstrip() + "..."
    return SavedResearchSummary(
        id=item.id,
        query=item.query,
        created_at=item.created_at,
        paper_count=len(json.loads(item.papers_json)),
        review_excerpt=excerpt,
    )


def _get_owned(db: Session, user: User, item_id: int) -> SavedResearch:
    item = db.scalar(select(SavedResearch).where(SavedResearch.id == item_id, SavedResearch.user_id == user.id))
    if item is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Saved research not found")
    return item


@router.post("", response_model=SavedResearchResponse, status_code=status.HTTP_201_CREATED)
def save_research(
    payload: SavedResearchCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> SavedResearchResponse:
    item = SavedResearch(
        user_id=current_user.id,
        query=payload.query.strip(),
        review_text=payload.review_text,
        papers_json=json.dumps([paper.model_dump(mode="json") for paper in payload.papers]),
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return _to_response(item)


@router.get("", response_model=list[SavedResearchSummary])
def list_saved_research(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> list[SavedResearchSummary]:
    items = list(
        db.scalars(
            select(SavedResearch)
            .where(SavedResearch.user_id == current_user.id)
            .order_by(SavedResearch.created_at.desc())
            .limit(100)
        )
    )
    return [_to_summary(item) for item in items]


@router.get("/{item_id}", response_model=SavedResearchResponse)
def get_saved_research(
    item_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> SavedResearchResponse:
    return _to_response(_get_owned(db, current_user, item_id))


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_saved_research(
    item_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> Response:
    db.delete(_get_owned(db, current_user, item_id))
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)
