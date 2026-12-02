package com.theatre.booking.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;

public class TheatreBookingDTO {

    private Integer bookingId;

    @NotBlank(message = "Customer name is required")
    @Size(max = 100, message = "Customer name must be at most 100 characters")
    private String customerName;

    @NotBlank(message = "Movie name is required")
    @Size(max = 100, message = "Movie name must be at most 100 characters")
    private String movieName;

    @NotNull(message = "Show date is required")
    private LocalDate showDate;

    @NotBlank(message = "Show time is required")
    @Size(max = 20, message = "Show time must be at most 20 characters")
    private String showTime;

    @NotNull(message = "Seats booked is required")
    @Min(value = 1, message = "Seats booked must be greater than 0")
    @Max(value = 500, message = "Seats booked cannot exceed 500")
    private Integer seatsBooked;

    /** Ticket price per seat. Input for POST/PUT, derived on output. */
    @NotNull(message = "Unit price is required")
    @DecimalMin(value = "0.01", message = "Unit price must be greater than 0")
    @Digits(integer = 6, fraction = 2, message = "Unit price format is invalid")
    private BigDecimal unitPrice;

    /** Calculated by the service: seatsBooked x unitPrice. Read-only. */
    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private BigDecimal totalAmount;

    public TheatreBookingDTO() {}

    public Integer getBookingId() { return bookingId; }
    public void setBookingId(Integer bookingId) { this.bookingId = bookingId; }
    public String getCustomerName() { return customerName; }
    public void setCustomerName(String customerName) { this.customerName = customerName; }
    public String getMovieName() { return movieName; }
    public void setMovieName(String movieName) { this.movieName = movieName; }
    public LocalDate getShowDate() { return showDate; }
    public void setShowDate(LocalDate showDate) { this.showDate = showDate; }
    public String getShowTime() { return showTime; }
    public void setShowTime(String showTime) { this.showTime = showTime; }
    public Integer getSeatsBooked() { return seatsBooked; }
    public void setSeatsBooked(Integer seatsBooked) { this.seatsBooked = seatsBooked; }
    public BigDecimal getUnitPrice() { return unitPrice; }
    public void setUnitPrice(BigDecimal unitPrice) { this.unitPrice = unitPrice; }
    public BigDecimal getTotalAmount() { return totalAmount; }
    public void setTotalAmount(BigDecimal totalAmount) { this.totalAmount = totalAmount; }
}
