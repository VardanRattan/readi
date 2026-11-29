import os
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, status
from app.routers.auth import require_auth
from app.models import ResumeParseOut, ResumeParseTextIn, ProfileDraft
from app.services.resume_parser import parse_resume_text, parse_resume_file

router = APIRouter(
    prefix="/api/resume", tags=["resume"], dependencies=[Depends(require_auth)]
)

MAX_FILE_SIZE = 5 * 1024 * 1024  # 5 MB


@router.post("/parse-text", response_model=ResumeParseOut)
def parse_text(data: ResumeParseTextIn):
    draft, warnings = parse_resume_text(data.raw_text)
    return ResumeParseOut(
        raw_text=data.raw_text, extracted_profile=draft, parser_warnings=warnings
    )


@router.post("/parse", response_model=ResumeParseOut)
async def parse_file(file: UploadFile = File(...)):
    if not file.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, detail="Missing filename"
        )

    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in [".pdf", ".txt"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported file extension. Only .pdf and .txt files are accepted.",
        )

    contents = await file.read()
    if len(contents) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty (0 bytes).",
        )
    if len(contents) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File exceeds maximum allowed size of 5 MB.",
        )

    draft, raw_text, warnings = parse_resume_file(contents, file.filename)
    return ResumeParseOut(
        raw_text=raw_text, extracted_profile=draft, parser_warnings=warnings
    )
