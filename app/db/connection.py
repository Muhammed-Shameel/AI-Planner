import pyodbc

def get_connection():
    conn = pyodbc.connect(
        "DRIVER={ODBC Driver 17 for SQL Server};"
        "SERVER=LAPTOP-7407DSGB;"
        "DATABASE=study_system;"
        "Trusted_Connection=yes;"
    )
    return conn