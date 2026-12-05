package com.theatre.booking.service;

import com.theatre.booking.dto.TheatreBookingDTO;

import java.time.LocalDate;
import java.util.List;

/**
 * Layer 2 - Business logic for reservations and ticket queries.
 */
public interface TheatreService {

    TheatreBookingDTO addBooking(TheatreBookingDTO dto);

    List<TheatreBookingDTO> getAllBookings();

    TheatreBookingDTO getBookingById(Integer id);

    TheatreBookingDTO updateBooking(Integer id, TheatreBookingDTO dto);

    void cancelBooking(Integer id);

    List<TheatreBookingDTO> getReportByDate(LocalDate showDate);

    List<TheatreBookingDTO> getReportByMovie(String movieName);

    List<TheatreBookingDTO> getReportByCustomer(String customerName);
}
