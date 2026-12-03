
import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import {
  FilmDto,
  FilmsResponseDto,
  ScheduleDto,
  ScheduleResponseDto,
} from '../films/dto/films.dto';
import { Film } from './entities/film.entity';
import { Schedule } from './entities/schedule.entity';
import { FilmWithScheduleDto } from './film.schema';

export type SeatGroup = {
  filmId: string;
  sessionId: string;
  keys: string[];
};

class SeatsConflictError extends Error {}


function toStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter(
      (item): item is string => typeof item === 'string',
    );
  }

  if (typeof value === 'string') {
    try {
      const parsed: unknown = JSON.parse(value);

      if (Array.isArray(parsed)) {
        return parsed.filter(
          (item): item is string => typeof item === 'string',
        );
      }
    } catch {
    }

    return value.length > 0 ? [value] : [];
  }

  return [];
}

function filmToDto(film: Film): FilmDto {
  return {
    id: film.id,
    rating: film.rating,
    director: film.director,
    tags: toStringArray(film.tags),
    title: film.title,
    about: film.about,
    description: film.description,
    image: film.image,
    cover: film.cover,
  };
}

function scheduleToDto(schedule: Schedule): ScheduleDto {
  return {
    id: schedule.id,
    daytime:
      schedule.daytime instanceof Date
        ? schedule.daytime.toISOString()
        : new Date(schedule.daytime).toISOString(),
    hall: String(schedule.hall),
    rows: schedule.rows,
    seats: schedule.seats,
    price: schedule.price,
    taken: toStringArray(schedule.taken),
  };
}

@Injectable()
export class Repository {
  constructor(private readonly dataSource: DataSource) {}

  async getFilms(): Promise<FilmsResponseDto> {
    const films = await this.dataSource
      .getRepository(Film)
      .find();

    return {
      total: films.length,
      items: films.map(filmToDto),
    };
  }

  async getFilmById(id: string): Promise<FilmDto | null> {
    const film = await this.dataSource
      .getRepository(Film)
      .findOneBy({ id });

    return film ? filmToDto(film) : null;
  }

  async getFilmSchedule(
    id: string,
  ): Promise<ScheduleResponseDto | null> {
    const film = await this.dataSource
      .getRepository(Film)
      .findOneBy({ id });

    if (!film) {
      return null;
    }

    const schedule = await this.dataSource
      .getRepository(Schedule)
      .find({
        where: { filmId: id },
        order: { daytime: 'ASC' },
      });

    const items = schedule.map(scheduleToDto);

    return {
      total: items.length,
      items,
    };
  }

  async saveFilms(films: FilmWithScheduleDto[]): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const filmRepository = manager.getRepository(Film);
      const scheduleRepository = manager.getRepository(Schedule);

      await filmRepository.insert(
        films.map((film) => ({
          id: film.id,
          rating: film.rating,
          director: film.director,
          tags: toStringArray(film.tags),
          title: film.title,
          about: film.about,
          description: film.description,
          image: film.image,
          cover: film.cover,
        })),
      );

      const schedules = films.flatMap((film) =>
        film.schedule.map((schedule) => ({
          id: schedule.id,
          daytime: new Date(schedule.daytime),
          hall: Number(schedule.hall),
          rows: schedule.rows,
          seats: schedule.seats,
          price: schedule.price,
          taken: toStringArray(schedule.taken),
          filmId: film.id,
        })),
      );

      if (schedules.length > 0) {
        await scheduleRepository.insert(schedules);
      }
    });
  }

  async findSession(filmId: string, sessionId: string) {
    const session = await this.dataSource
      .getRepository(Schedule)
      .findOneBy({ id: sessionId, filmId });

    return session ? scheduleToDto(session) : null;
  }

  async takeSeats(
    filmId: string,
    sessionId: string,
    keys: string[],
  ): Promise<boolean> {
    return this.takeSeatsAtomic([{ filmId, sessionId, keys }]);
  }

  async takeSeatsAtomic(groups: SeatGroup[]): Promise<boolean> {
    const ordered = [...groups].sort((a, b) =>
      a.sessionId.localeCompare(b.sessionId),
    );

    try {
      await this.dataSource.transaction(async (manager) => {
        const scheduleRepository = manager.getRepository(Schedule);

        for (const { filmId, sessionId, keys } of ordered) {
          const schedule = await scheduleRepository.findOne({
            where: { id: sessionId, filmId },
            lock: { mode: 'pessimistic_write' },
          });

          if (!schedule) {
            throw new SeatsConflictError();
          }

          const takenSeats = new Set(
            toStringArray(schedule.taken),
          );

          if (keys.some((key) => takenSeats.has(key))) {
            throw new SeatsConflictError();
          }

          schedule.taken = [...takenSeats, ...keys];

          await scheduleRepository.save(schedule);
        }
      });

      return true;
    } catch (e) {
      if (e instanceof SeatsConflictError) {
        return false;
      }

      throw e;
    }
  }
}
