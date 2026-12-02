
package com.theatre.booking.service;

import com.theatre.booking.dto.TheatreBookingDTO;
import com.theatre.booking.entity.TheatreBooking;
import com.theatre.booking.exception.ResourceNotFoundException;
import com.theatre.booking.repository.TheatreRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;
import java.util.regex.Pattern;

@Service
@Transactional
public class TheatreServiceImpl implements TheatreService {

    private static final Pattern TIME_PATTERN = Pattern.compile(
        "^(([01]?\\d|2[0-3]):[0-5]\\d|(0?[1-9]|1[0-2]):[0-5]\\d\\s?(?i:AM|PM))$"
    );

    private final TheatreRepository repository;

    public TheatreServiceImpl(TheatreRepository repository) {
        this.repository = repository;
    }

    @Override
    public TheatreBookingDTO addBooking(TheatreBookingDTO dto) {
        TheatreBooking entity = new TheatreBooking();
        applyDto(entity, dto);
        return toDto(repository.save(entity));
    }

    @Override
    @Transactional(readOnly = true)
    public List<TheatreBookingDTO> getAllBookings() {
        return repository.findAll().stream().map(this::toDto).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public TheatreBookingDTO getBookingById(Integer id) {
        return toDto(find(id));
    }

    @Override
    public TheatreBookingDTO updateBooking(Integer id, TheatreBookingDTO dto) {
        TheatreBooking entity = find(id);
        applyDto(entity, dto);
        return toDto(repository.save(entity));
    }

    @Override
    public void cancelBooking(Integer id) {
        repository.delete(find(id));
    }

    @Override
    @Transactional(readOnly = true)
    public List<TheatreBookingDTO> reportByDate(LocalDate showDate) {
        return repository.findByShowDate(showDate)
                .stream().map(this::toDto).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<TheatreBookingDTO> reportByMovie(String movieName) {
        return repository.findByMovieNameIgnoreCase(movieName.trim())
                .stream().map(this::toDto).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<TheatreBookingDTO> reportByCustomer(String customerName) {
        return repository.findByCustomerNameIgnoreCase(customerName.trim())
                .stream().map(this::toDto).toList();
    }

    // Helpers

    private TheatreBooking find(Integer id) {
        return repository.findById(id)
                .orElseThrow(() ->
                    new ResourceNotFoundException(
                        "Booking not found with id " + id
                    ));
    }

    private void applyDto(TheatreBooking e, TheatreBookingDTO d) {

        if (d.getSeatsBooked() == null || d.getSeatsBooked() <= 0) {
            throw new IllegalArgumentException(
                "Seats booked must be greater than 0"
            );
        }

        String time = d.getShowTime() == null
                ? "" : d.getShowTime().trim();

        if (!TIME_PATTERN.matcher(time).matches()) {
            throw new IllegalArgumentException(
                "Show time must look like 18:30 or 6:30 PM"
            );
        }

        if (d.getUnitPrice() == null ||
                d.getUnitPrice().signum() <= 0) {
            throw new IllegalArgumentException(
                "Unit price must be greater than 0"
            );
        }

        e.setCustomerName(d.getCustomerName().trim());
        e.setMovieName(d.getMovieName().trim());
        e.setShowDate(d.getShowDate());
        e.setShowTime(time);
        e.setSeatsBooked(d.getSeatsBooked());

        // IMPORTANT: Save unit price into the entity
        e.setUnitPrice(d.getUnitPrice());

        // Calculate total amount
        e.setTotalAmount(
            d.getUnitPrice()
                .multiply(BigDecimal.valueOf(d.getSeatsBooked()))
                .setScale(2, RoundingMode.HALF_UP)
        );
    }

    private TheatreBookingDTO toDto(TheatreBooking e) {

        TheatreBookingDTO d = new TheatreBookingDTO();

        d.setBookingId(e.getBookingId());
        d.setCustomerName(e.getCustomerName());
        d.setMovieName(e.getMovieName());
        d.setShowDate(e.getShowDate());
        d.setShowTime(e.getShowTime());
        d.setSeatsBooked(e.getSeatsBooked());

        d.setUnitPrice(e.getUnitPrice());
        d.setTotalAmount(e.getTotalAmount());

        return d;
    }
}
