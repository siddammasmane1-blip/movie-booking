package com.theatre.booking.service.impl;

import com.theatre.booking.dto.MovieDTO;
import com.theatre.booking.exception.InvalidBookingException;
import com.theatre.booking.exception.ResourceNotFoundException;
import com.theatre.booking.model.Movie;
import com.theatre.booking.repository.MovieRepository;
import com.theatre.booking.repository.TheatreRepository;
import com.theatre.booking.service.MovieService;
import com.theatre.booking.util.TimeUtil;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.Comparator;
import java.util.List;

@Service
@Transactional
public class MovieServiceImpl implements MovieService {

    private final MovieRepository movies;
    private final TheatreRepository bookings;

    public MovieServiceImpl(MovieRepository movies, TheatreRepository bookings) {
        this.movies = movies;
        this.bookings = bookings;
    }

    @Override
    public MovieDTO addMovie(MovieDTO dto) {
        Movie movie = new Movie();
        copyToEntity(dto, movie, null);
        return toDto(movies.save(movie), LocalDate.now());
    }

    @Override
    @Transactional(readOnly = true)
    public List<MovieDTO> getAllMovies(LocalDate date) {
        LocalDate day = date != null ? date : LocalDate.now();
        return movies.findAll(Sort.by(Sort.Direction.ASC, "title")).stream().map(m -> toDto(m, day)).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public MovieDTO getMovieById(Integer id, LocalDate date) {
        return toDto(findOrThrow(id), date != null ? date : LocalDate.now());
    }

    @Override
    public MovieDTO updateMovie(Integer id, MovieDTO dto) {
        Movie movie = findOrThrow(id);
        copyToEntity(dto, movie, id);
        return toDto(movies.save(movie), LocalDate.now());
    }

    @Override
    public void deleteMovie(Integer id) {
        movies.delete(findOrThrow(id));
    }

    // --------------------------------------------------------------- helpers

    private Movie findOrThrow(Integer id) {
        return movies.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Movie with id " + id + " was not found"));
    }

    private void copyToEntity(MovieDTO dto, Movie movie, Integer currentId) {
        String title = dto.getTitle().trim();
        movies.findByTitleIgnoreCase(title).ifPresent(existing -> {
            if (currentId == null || !existing.getMovieId().equals(currentId)) {
                throw new InvalidBookingException("A movie named '" + title + "' already exists");
            }
        });

        List<String> times = dto.getShowTimes().stream()
                .map(t -> {
                    String n = TimeUtil.normalize(t);
                    if (n == null) {
                        throw new InvalidBookingException("Invalid show time '" + t + "'. Use a time like 07:30 PM");
                    }
                    return n;
                })
                .distinct()
                .sorted(Comparator.comparingInt(TimeUtil::minutesOfDay))
                .toList();

        movie.setTitle(title);
        movie.setGenre(blankToNull(dto.getGenre()));
        movie.setLanguage(blankToNull(dto.getLanguage()));
        movie.setDurationMinutes(dto.getDurationMinutes());
        movie.setPosterUrl(blankToNull(dto.getPosterUrl()));
        movie.setTicketPrice(dto.getTicketPrice().setScale(2, RoundingMode.HALF_UP));
        movie.setTotalSeats(dto.getTotalSeats());
        movie.setShowTimes(String.join(",", times));
    }

    private String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.trim();
    }

    private MovieDTO toDto(Movie m, LocalDate day) {
        MovieDTO dto = new MovieDTO();
        dto.setMovieId(m.getMovieId());
        dto.setTitle(m.getTitle());
        dto.setGenre(m.getGenre());
        dto.setLanguage(m.getLanguage());
        dto.setDurationMinutes(m.getDurationMinutes());
        dto.setPosterUrl(m.getPosterUrl());
        dto.setTicketPrice(m.getTicketPrice());
        dto.setTotalSeats(m.getTotalSeats());
        dto.setShowTimes(m.showTimeList());
        dto.setAvailabilityDate(day);
        dto.setAvailability(m.showTimeList().stream().map(time -> {
            int sold = (int) bookings.sumSeatsForShow(m.getTitle(), day, time);
            return new MovieDTO.ShowAvailability(time, sold, Math.max(0, m.getTotalSeats() - sold));
        }).toList());
        return dto;
    }
}
