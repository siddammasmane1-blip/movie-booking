package com.theatre.booking.service.impl;

import com.theatre.booking.dto.TheatreBookingDTO;
import com.theatre.booking.exception.InvalidBookingException;
import com.theatre.booking.exception.ResourceNotFoundException;
import com.theatre.booking.model.Movie;
import com.theatre.booking.model.TheatreBooking;
import com.theatre.booking.repository.MovieRepository;
import com.theatre.booking.repository.TheatreRepository;
import com.theatre.booking.service.TheatreService;
import com.theatre.booking.util.TimeUtil;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;

@Service
@Transactional
public class TheatreServiceImpl implements TheatreService {

    private final TheatreRepository repository;
    private final MovieRepository movieRepository;

    public TheatreServiceImpl(TheatreRepository repository, MovieRepository movieRepository) {
        this.repository = repository;
        this.movieRepository = movieRepository;
    }

    // ------------------------------------------------------------------ CRUD

    @Override
    public TheatreBookingDTO addBooking(TheatreBookingDTO dto) {
        TheatreBooking booking = new TheatreBooking();
        validateAndCopy(dto, booking, null);
        return toDto(repository.save(booking));
    }

    @Override
    @Transactional(readOnly = true)
    public List<TheatreBookingDTO> getAllBookings() {
        return repository.findAll(Sort.by(Sort.Direction.DESC, "bookingId"))
                .stream().map(this::toDto).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public TheatreBookingDTO getBookingById(Integer id) {
        return toDto(findOrThrow(id));
    }

    @Override
    public TheatreBookingDTO updateBooking(Integer id, TheatreBookingDTO dto) {
        TheatreBooking booking = findOrThrow(id);
        validateAndCopy(dto, booking, booking);
        return toDto(repository.save(booking));
    }

    @Override
    public void cancelBooking(Integer id) {
        repository.delete(findOrThrow(id));
    }

    // --------------------------------------------------------------- Reports

    @Override
    @Transactional(readOnly = true)
    public List<TheatreBookingDTO> getReportByDate(LocalDate showDate) {
        if (showDate == null) {
            throw new InvalidBookingException("showDate is required (format yyyy-MM-dd)");
        }
        return repository.findByShowDate(showDate).stream().map(this::toDto).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<TheatreBookingDTO> getReportByMovie(String movieName) {
        requireText(movieName, "movieName");
        return repository.findByMovieNameIgnoreCase(movieName.trim()).stream().map(this::toDto).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<TheatreBookingDTO> getReportByCustomer(String customerName) {
        requireText(customerName, "customerName");
        return repository.findByCustomerNameIgnoreCase(customerName.trim()).stream().map(this::toDto).toList();
    }

    // --------------------------------------------------------------- Helpers

    private TheatreBooking findOrThrow(Integer id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Booking with id " + id + " was not found"));
    }

    private void requireText(String value, String name) {
        if (value == null || value.isBlank()) {
            throw new InvalidBookingException(name + " is required");
        }
    }

    /**
     * Business rules: seats booked > 0, show time format check, the movie must be showing at that time,
     * and the seats must still be available. TotalAmount = SeatsBooked x UnitPrice.
     */
    private void validateAndCopy(TheatreBookingDTO dto, TheatreBooking entity, TheatreBooking existing) {
        if (dto.getSeatsBooked() == null || dto.getSeatsBooked() <= 0) {
            throw new InvalidBookingException("Seats booked must be greater than 0");
        }
        String time = TimeUtil.normalize(dto.getShowTime());
        if (time == null) {
            throw new InvalidBookingException("Show time must look like 19:30 or 07:30 PM");
        }
        if (dto.getUnitPrice() == null || dto.getUnitPrice().compareTo(BigDecimal.ZERO) <= 0) {
            throw new InvalidBookingException("Unit price must be greater than 0");
        }

        String movieName = dto.getMovieName().trim();
        Movie movie = movieRepository.findByTitleIgnoreCase(movieName).orElse(null);
        if (movie != null) {
            movieName = movie.getTitle();
            if (!movie.showTimeList().contains(time)) {
                throw new InvalidBookingException("'" + movie.getTitle() + "' is not showing at " + time
                        + ". Show times: " + String.join(", ", movie.showTimeList()));
            }
            long sold = repository.sumSeatsForShow(movie.getTitle(), dto.getShowDate(), time);
            if (existing != null && sameShow(existing, movie.getTitle(), dto.getShowDate(), time)) {
                sold -= existing.getSeatsBooked();
            }
            long left = movie.getTotalSeats() - sold;
            if (dto.getSeatsBooked() > left) {
                throw new InvalidBookingException(left <= 0
                        ? "This show is sold out"
                        : "Only " + left + " seat(s) left for this show");
            }
        }

        BigDecimal unitPrice = dto.getUnitPrice().setScale(2, RoundingMode.HALF_UP);
        entity.setCustomerName(dto.getCustomerName().trim());
        entity.setMovieName(movieName);
        entity.setShowDate(dto.getShowDate());
        entity.setShowTime(time);
        entity.setSeatsBooked(dto.getSeatsBooked());
        entity.setUnitPrice(unitPrice);
        entity.setTotalAmount(unitPrice.multiply(BigDecimal.valueOf(dto.getSeatsBooked())));
    }

    private boolean sameShow(TheatreBooking b, String movie, LocalDate date, String time) {
        return b.getMovieName().equalsIgnoreCase(movie) && b.getShowDate().equals(date) && b.getShowTime().equals(time);
    }

    private TheatreBookingDTO toDto(TheatreBooking entity) {
        TheatreBookingDTO dto = new TheatreBookingDTO();
        dto.setBookingId(entity.getBookingId());
        dto.setCustomerName(entity.getCustomerName());
        dto.setMovieName(entity.getMovieName());
        dto.setShowDate(entity.getShowDate());
        dto.setShowTime(entity.getShowTime());
        dto.setSeatsBooked(entity.getSeatsBooked());
        dto.setUnitPrice(entity.getUnitPrice());
        dto.setTotalAmount(entity.getTotalAmount());
        return dto;
    }
}
