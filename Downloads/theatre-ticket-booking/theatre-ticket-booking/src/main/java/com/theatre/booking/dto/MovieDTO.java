package com.theatre.booking.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public class MovieDTO {

    /** Seats left for one show time on the requested date. */
    public record ShowAvailability(String time, int seatsSold, int seatsLeft) {
    }

    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private Integer movieId;

    @NotBlank(message = "Movie title is required")
    @Size(max = 100, message = "Title must be at most 100 characters")
    private String title;

    @Size(max = 50, message = "Genre must be at most 50 characters")
    private String genre;

    @Size(max = 30, message = "Language must be at most 30 characters")
    private String language;

    @NotNull(message = "Duration is required")
    @Min(value = 1, message = "Duration must be at least 1 minute")
    @Max(value = 600, message = "Duration cannot exceed 600 minutes")
    private Integer durationMinutes;

    @Size(max = 2000000, message = "Poster image is too large")
    private String posterUrl;

    @NotNull(message = "Ticket price is required")
    @DecimalMin(value = "0.01", message = "Ticket price must be greater than 0")
    @Digits(integer = 8, fraction = 2, message = "Ticket price allows up to 8 digits and 2 decimals")
    private BigDecimal ticketPrice;

    @NotNull(message = "Total seats is required")
    @Min(value = 1, message = "Total seats must be at least 1")
    @Max(value = 1000, message = "Total seats cannot exceed 1000")
    private Integer totalSeats;

    @NotEmpty(message = "Add at least one show time")
    private List<String> showTimes;

    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private LocalDate availabilityDate;

    @JsonProperty(access = JsonProperty.Access.READ_ONLY)
    private List<ShowAvailability> availability;

    public MovieDTO() {
    }

    public Integer getMovieId() { return movieId; }
    public void setMovieId(Integer movieId) { this.movieId = movieId; }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }

    public String getGenre() { return genre; }
    public void setGenre(String genre) { this.genre = genre; }

    public String getLanguage() { return language; }
    public void setLanguage(String language) { this.language = language; }

    public Integer getDurationMinutes() { return durationMinutes; }
    public void setDurationMinutes(Integer durationMinutes) { this.durationMinutes = durationMinutes; }

    public String getPosterUrl() { return posterUrl; }
    public void setPosterUrl(String posterUrl) { this.posterUrl = posterUrl; }

    public BigDecimal getTicketPrice() { return ticketPrice; }
    public void setTicketPrice(BigDecimal ticketPrice) { this.ticketPrice = ticketPrice; }

    public Integer getTotalSeats() { return totalSeats; }
    public void setTotalSeats(Integer totalSeats) { this.totalSeats = totalSeats; }

    public List<String> getShowTimes() { return showTimes; }
    public void setShowTimes(List<String> showTimes) { this.showTimes = showTimes; }

    public LocalDate getAvailabilityDate() { return availabilityDate; }
    public void setAvailabilityDate(LocalDate availabilityDate) { this.availabilityDate = availabilityDate; }

    public List<ShowAvailability> getAvailability() { return availability; }
    public void setAvailability(List<ShowAvailability> availability) { this.availability = availability; }
}
