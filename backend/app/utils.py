from datetime import date, datetime
from zoneinfo import ZoneInfo

IST = ZoneInfo("Asia/Kolkata")


def today_ist() -> date:
    """'Today' for the hospital (India). Used for the 'no future date' rule."""
    return datetime.now(IST).date()
