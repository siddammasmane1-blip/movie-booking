-- Optional demo rows. Run after the application has started once (table exists).
USE theatre_db;

INSERT INTO TheatreBookings (CustomerName, MovieName, ShowDate, ShowTime, SeatsBooked, UnitPrice, TotalAmount) VALUES
('Ananya Rao',   'Interstellar',      '2026-12-05', '19:30',    4, 250.00, 1000.00),
('Rahul Shetty', 'Dune: Part Two',    '2026-12-05', '21:45',    2, 300.00,  600.00),
('Meera Nair',   'Interstellar',      '2026-12-06', '04:15 PM', 3, 220.00,  660.00),
('Kiran Bhat',   'Inside Out 2',      '2026-12-06', '11:00 AM', 5, 180.00,  900.00),
('Ananya Rao',   'Dune: Part Two',    '2026-12-07', '18:00',    2, 300.00,  600.00);
