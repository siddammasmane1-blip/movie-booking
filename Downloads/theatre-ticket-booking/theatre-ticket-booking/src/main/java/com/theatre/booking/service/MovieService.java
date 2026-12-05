package com.theatre.booking.service;

import com.theatre.booking.dto.MovieDTO;

import java.time.LocalDate;
import java.util.List;

public interface MovieService {

    MovieDTO addMovie(MovieDTO dto);

    List<MovieDTO> getAllMovies(LocalDate date);

    MovieDTO getMovieById(Integer id, LocalDate date);

    MovieDTO updateMovie(Integer id, MovieDTO dto);

    void deleteMovie(Integer id);
}
