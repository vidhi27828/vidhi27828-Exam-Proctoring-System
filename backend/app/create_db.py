from database import engine, Base
import models  # import models so that classes are registered on Base

def main():
    Base.metadata.create_all(bind=engine)
    print("Database tables created in ./test.db")

if __name__ == "__main__":
    main()
