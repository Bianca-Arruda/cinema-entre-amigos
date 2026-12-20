from sqlalchemy import inspect, text
from sqlalchemy.schema import CreateColumn

from app.database.connection import engine
from app.models.room import Room


def migrate_room_history():
    inspector = inspect(engine)

    if not inspector.has_table("rooms"):
        return

    existing_columns = {
        column["name"]
        for column in inspector.get_columns("rooms")
    }

    new_columns = [
        Room.__table__.c.started_at,
        Room.__table__.c.finished_at,
    ]

    with engine.begin() as connection:
        for column in new_columns:
            if column.name in existing_columns:
                continue

            column_definition = str(
                CreateColumn(column).compile(dialect=engine.dialect)
            )

            connection.execute(
                text(
                    f"ALTER TABLE rooms ADD COLUMN {column_definition}"
                )
            )