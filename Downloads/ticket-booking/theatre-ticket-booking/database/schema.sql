-- Layer 4: MySQL schema (optional - Hibernate creates this automatically with ddl-auto=update)
CREATE DATABASE IF NOT EXISTS theatre_db;
USE theatre_db;

CREATE TABLE IF NOT EXISTS TheatreBookings (
    BookingID     INT           NOT NULL AUTO_INCREMENT PRIMARY KEY,
    CustomerName  VARCHAR(100)  NOT NULL,
    MovieName     VARCHAR(100)  NOT NULL,
    ShowDate      DATE          NOT NULL,
    ShowTime      VARCHAR(20)   NOT NULL,
    SeatsBooked   INT           NOT NULL,
    UnitPrice     DECIMAL(10,2) NOT NULL,   -- added so TotalAmount can be recalculated on edit
    TotalAmount   DECIMAL(10,2) NOT NULL
);
