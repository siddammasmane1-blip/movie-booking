package com.theatre.booking.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.List;

/**
 * A movie that is currently showing: price, seat capacity, show timings and poster.
 */
@Entity
@Table(name = "Movies")
public class Movie {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "MovieID")
    private Integer movieId;

    @Column(name = "Title", nullable = false, unique = true, length = 100)
    private String title;

    @Column(name = "Genre", length = 50)
    private String genre;

    @Column(name = "Language", length = 30)
    private String language;

    @Column(name = "DurationMinutes", nullable = false)
    private Integer durationMinutes;

    /** Image URL or an uploaded image stored as a data URL. */
    @Column(name = "PosterUrl", columnDefinition = "MEDIUMTEXT")
    private String posterUrl;

    @Column(name = "TicketPrice", nullable = false, precision = 10, scale = 2)
    private BigDecimal ticketPrice;

    @Column(name = "TotalSeats", nullable = false)
    private Integer totalSeats;

    /** Comma separated canonical times, e.g. "10:30 AM,02:00 PM,07:30 PM". */
    @Column(name = "ShowTimes", nullable = false, length = 300)
    private String showTimes;

    public Movie() {
    }

    public List<String> showTimeList() {
        if (showTimes == null || showTimes.isBlank()) {
            return List.of();
        }
        return Arrays.stream(showTimes.split(",")).map(String::trim).filter(s -> !s.isEmpty()).toList();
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

    public String getShowTimes() { return showTimes; }
    public void setShowTimes(String showTimes) { this.showTimes = showTimes; }
}
