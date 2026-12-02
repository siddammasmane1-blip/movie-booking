package com.theatre.booking.repository;

import com.theatre.booking.model.TheatreBooking;
import org.springframework.data.jpa.repository.JpaRepository;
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
}
