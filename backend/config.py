import os

class Config:
    SECRET_KEY = 'spps-super-secret-key-hackathon-2024-abcdefgh'
    JWT_SECRET_KEY = 'spps-jwt-super-secret-key-hackathon-2024-abcdefgh'
    BASE_DIR = os.path.dirname(os.path.abspath(__file__))
    DB_PATH = os.path.join(BASE_DIR, '..', 'database', 'spps.db')
    SQLALCHEMY_DATABASE_URI = 'sqlite:///' + os.path.abspath(DB_PATH)
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    JWT_ACCESS_TOKEN_EXPIRES = False