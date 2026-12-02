package com.theatre.booking.service.impl;

import com.theatre.booking.dto.TheatreBookingDTO;
import com.theatre.booking.exception.InvalidBookingException;
import com.theatre.booking.exception.ResourceNotFoundException;
import com.theatre.booking.model.TheatreBooking;
import com.theatre.booking.repository.TheatreRepository;
import com.theatre.booking.service.TheatreService;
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

    public TheatreServiceImpl(TheatreRepository repository) {
        this.repository = repository;
    }

    // ------------------------------------------------------------------ CRUD

    @Override
    public TheatreBookingDTO addBooking(TheatreBookingDTO dto) {
        validate(dto);
        TheatreBooking booking = new TheatreBooking();
        copyToEntity(dto, booking);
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
        validate(dto);
        TheatreBooking booking = findOrThrow(id);
        copyToEntity(dto, booking);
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

    /** Business rules: seats booked > 0 and show time format check. */
    private void validate(TheatreBookingDTO dto) {
        if (dto.getSeatsBooked() == null || dto.getSeatsBooked() <= 0) {
            throw new InvalidBookingException("Seats booked must be greater than 0");
        }
        if (dto.getShowTime() == null || !dto.getShowTime().trim().matches(TheatreBookingDTO.SHOW_TIME_REGEX)) {
            throw new InvalidBookingException("Show time must look like 19:30 or 07:30 PM");
        }
        if (dto.getUnitPrice() == null || dto.getUnitPrice().compareTo(BigDecimal.ZERO) <= 0) {
            throw new InvalidBookingException("Unit price must be greater than 0");
        }
    }

    private void requireText(String value, String name) {
        if (value == null || value.isBlank()) {
            throw new InvalidBookingException(name + " is required");
        }
    }

    /** TotalAmount = SeatsBooked x UnitPrice. */
    private void copyToEntity(TheatreBookingDTO dto, TheatreBooking entity) {
        entity.setCustomerName(dto.getCustomerName().trim());
        entity.setMovieName(dto.getMovieName().trim());
        entity.setShowDate(dto.getShowDate());
        entity.setShowTime(dto.getShowTime().trim().toUpperCase());
        entity.setSeatsBooked(dto.getSeatsBooked());
        BigDecimal unitPrice = dto.getUnitPrice().setScale(2, RoundingMode.HALF_UP);
        entity.setUnitPrice(unitPrice);
        entity.setTotalAmount(unitPrice.multiply(BigDecimal.valueOf(dto.getSeatsBooked())));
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
