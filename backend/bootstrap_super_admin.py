#Create the two new administrator tables if they don't exist.
#Ask for your email address.
#Securely ask you to enter and confirm your password.
#Hash the password with Argon2.
#Save the account in your existing MySQL database.
#Refuse to run if an administrator account already exists.

from getpass import getpass

from sqlalchemy import select, func
from sqlalchemy.exc import IntegrityError

from database import Base, engine, SessionLocal
from models import AdminUser, AdminInvitation
from services.auth_service import hash_password


def create_super_admin():
    # Create only the new admin tables.
    # Existing Reel and YouTube tables are not modified.
    Base.metadata.create_all(
        bind=engine,
        tables=[
            AdminUser.__table__,
            AdminInvitation.__table__
        ]
    )

    db = SessionLocal()

    try:
        # This bootstrap script is only for initial setup.
        existing_count = db.scalar(
            select(func.count()).select_from(AdminUser)
        )

        if existing_count:
            print("Administrator account already exists.")
            print("Bootstrap is disabled for security.")
            return

        email = input("Enter Super Admin email: ").strip().lower()

        if (
            not email
            or "@" not in email
            or "." not in email.split("@")[-1]
        ):
            print("Please enter a valid email address.")
            return

        password = getpass("Enter password: ")
        confirm_password = getpass("Confirm password: ")

        if password != confirm_password:
            print("Passwords do not match.")
            return

        try:
            password_hash = hash_password(password)
        except ValueError as error:
            print(error)
            return

        admin = AdminUser(
            email=email,
            password_hash=password_hash,
            role="super_admin",
            is_active=True
        )

        db.add(admin)
        db.commit()

        print("\nSuper Admin created successfully!")
        print(f"Email: {email}")
        print("Role: super_admin")

    except IntegrityError:
        db.rollback()
        print("An account with this email may already exist.")

    except Exception:
        db.rollback()
        print("Super Admin creation failed. Check your backend logs.")
        raise

    finally:
        db.close()


if __name__ == "__main__":
    create_super_admin()
