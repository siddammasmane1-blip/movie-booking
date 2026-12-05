package com.theatre.booking.config;

import com.theatre.booking.model.Movie;
import com.theatre.booking.model.TheatreBooking;
import com.theatre.booking.repository.MovieRepository;
import com.theatre.booking.repository.TheatreRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * Adds a few movies and bookings on the very first start so the dashboard is not empty.
 * Switch off with app.seed-demo-data=false.
 */
@Component
public class DemoDataLoader implements CommandLineRunner {

    private final MovieRepository movies;
    private final TheatreRepository bookings;
    private final boolean enabled;

    public DemoDataLoader(MovieRepository movies, TheatreRepository bookings,
                          @Value("${app.seed-demo-data:true}") boolean enabled) {
        this.movies = movies;
        this.bookings = bookings;
        this.enabled = enabled;
    }

    @Override
    public void run(String... args) {
        if (!enabled || movies.count() > 0) {
            return;
        }
        movie("Midnight Express", "Thriller", "Hindi", 138, "250.00", 120, "10:30 AM,02:00 PM,07:30 PM");
        movie("The Last Monsoon", "Drama", "Kannada", 152, "220.00", 100, "11:00 AM,03:15 PM,08:00 PM");
        movie("Galaxy Rangers", "Sci-Fi", "English", 126, "300.00", 150, "09:45 AM,01:30 PM,06:15 PM,09:30 PM");
        movie("Laugh Riot", "Comedy", "Tamil", 118, "180.00", 90, "12:00 PM,04:00 PM,08:15 PM");
        movie("Silent Harbour", "Mystery", "English", 131, "260.00", 80, "02:30 PM,07:00 PM");
        movie("Dhoom Nagar", "Action", "Hindi", 145, "280.00", 130, "10:00 AM,01:45 PM,05:30 PM,09:15 PM");

        if (bookings.count() == 0) {
            LocalDate today = LocalDate.now();
            booking("Ananya Rao", "Midnight Express", today, "07:30 PM", 4, "250.00");
            booking("Rahul Shetty", "Galaxy Rangers", today, "06:15 PM", 2, "300.00");
            booking("Meera Nair", "The Last Monsoon", today.plusDays(1), "03:15 PM", 3, "220.00");
            booking("Kiran Bhat", "Laugh Riot", today.plusDays(1), "08:15 PM", 5, "180.00");
            booking("Ananya Rao", "Dhoom Nagar", today.plusDays(2), "09:15 PM", 2, "280.00");
        }
    }

    private void movie(String title, String genre, String language, int minutes, String price, int seats, String times) {
        Movie m = new Movie();
        m.setTitle(title);
        m.setGenre(genre);
        m.setLanguage(language);
        m.setDurationMinutes(minutes);
        m.setTicketPrice(new BigDecimal(price));
        m.setTotalSeats(seats);
        m.setShowTimes(times);
        movies.save(m);
    }

    private void booking(String customer, String movie, LocalDate date, String time, int seats, String price) {
        TheatreBooking b = new TheatreBooking();
        b.setCustomerName(customer);
        b.setMovieName(movie);
        b.setShowDate(date);
        b.setShowTime(time);
        b.setSeatsBooked(seats);
        b.setUnitPrice(new BigDecimal(price));
        b.setTotalAmount(new BigDecimal(price).multiply(BigDecimal.valueOf(seats)));
        bookings.save(b);
    }
}
