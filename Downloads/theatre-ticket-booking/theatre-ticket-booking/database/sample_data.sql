-- Optional. The application already inserts demo movies and bookings on its first start
-- (app.seed-demo-data=true), so you normally do not need this file.
USE theatre_db;

INSERT INTO TheatreBookings (CustomerName, MovieName, ShowDate, ShowTime, SeatsBooked, UnitPrice, TotalAmount) VALUES
('Ananya Rao',   'Midnight Express', CURDATE(),                      '07:30 PM', 4, 250.00, 1000.00),
('Rahul Shetty', 'Galaxy Rangers',   CURDATE(),                      '06:15 PM', 2, 300.00,  600.00),
('Meera Nair',   'The Last Monsoon', DATE_ADD(CURDATE(), INTERVAL 1 DAY), '03:15 PM', 3, 220.00,  660.00);
