package com.theatre.booking.controller;

import com.theatre.booking.dto.TheatreBookingDTO;
import com.theatre.booking.service.TheatreService;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

/**
 * Layer 1 - Presentation layer: REST endpoints for /api/v1/theatre-bookings.
 */
@RestController
@RequestMapping("/api/v1/theatre-bookings")
public class TheatreController {

    private final TheatreService service;

    public TheatreController(TheatreService service) {
        this.service = service;
    }

    /** BookingAdd - 201 Created */
    @PostMapping
    public ResponseEntity<TheatreBookingDTO> addBooking(@Valid @RequestBody TheatreBookingDTO dto) {
        return ResponseEntity.status(HttpStatus.CREATED).body(service.addBooking(dto));
    }

    /** BookingDisplay - 200 OK */
    @GetMapping
    public ResponseEntity<List<TheatreBookingDTO>> getAllBookings() {
        return ResponseEntity.ok(service.getAllBookings());
    }

    /** BookingGetById - 200 OK / 404 */
    @GetMapping("/{id}")
    public ResponseEntity<TheatreBookingDTO> getBookingById(@PathVariable Integer id) {
        return ResponseEntity.ok(service.getBookingById(id));
    }

    /** BookingUpdate - 200 OK / 404 */
    @PutMapping("/{id}")
    public ResponseEntity<TheatreBookingDTO> updateBooking(@PathVariable Integer id,
                                                           @Valid @RequestBody TheatreBookingDTO dto) {
        return ResponseEntity.ok(service.updateBooking(id, dto));
    }

    /** BookingCancel - 204 No Content / 404 */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> cancelBooking(@PathVariable Integer id) {
        service.cancelBooking(id);
        return ResponseEntity.noContent().build();
    }

    /** Rep: Date - GET /reports/date?showDate=yyyy-MM-dd */
    @GetMapping("/reports/date")
    public ResponseEntity<List<TheatreBookingDTO>> reportByDate(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate showDate) {
        return ResponseEntity.ok(service.getReportByDate(showDate));
    }

    /** Rep: Movie - GET /reports/movie?movieName= */
    @GetMapping("/reports/movie")
    public ResponseEntity<List<TheatreBookingDTO>> reportByMovie(@RequestParam String movieName) {
        return ResponseEntity.ok(service.getReportByMovie(movieName));
    }

    /** Rep: Customer - GET /reports/customer?customerName= */
    @GetMapping("/reports/customer")
    public ResponseEntity<List<TheatreBookingDTO>> reportByCustomer(@RequestParam String customerName) {
        return ResponseEntity.ok(service.getReportByCustomer(customerName));
    }
}
