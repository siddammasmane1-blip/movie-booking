package com.theatre.booking.repository;

import com.theatre.booking.model.TheatreBooking;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;

/**
 * Layer 3 - Spring Data JPA repository with the custom query signatures from the specification.
 */
@Repository
public interface TheatreRepository extends JpaRepository<TheatreBooking, Integer> {

    List<TheatreBooking> findByShowDate(LocalDate showDate);

    List<TheatreBooking> findByMovieNameIgnoreCase(String movieName);

    List<TheatreBooking> findByCustomerNameIgnoreCase(String customerName);

    /** Seats already sold for one show (movie + date + time). */
    @Query("select coalesce(sum(b.seatsBooked), 0L) from TheatreBooking b "
            + "where lower(b.movieName) = lower(:movieName) and b.showDate = :showDate and b.showTime = :showTime")
    long sumSeatsForShow(@Param("movieName") String movieName,
                         @Param("showDate") LocalDate showDate,
                         @Param("showTime") String showTime);
}
