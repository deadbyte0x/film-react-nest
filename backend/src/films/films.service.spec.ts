
import { Test, TestingModule } from '@nestjs/testing';
import { FilmsController } from './films.controller';
import { FilmsService } from './films.service';
import { FilmsResponseDto, ScheduleResponseDto } from './dto/films.dto';

describe('FilmsController', () => {
  let controller: FilmsController;
  let filmsService: FilmsService;

  const mockFilmsService = {
    getFilms: jest.fn(),
    getFilmsSchedule: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [FilmsController],
      providers: [
        {
          provide: FilmsService,
          useValue: mockFilmsService,
        },
      ],
    }).compile();

    controller = module.get<FilmsController>(FilmsController);
    filmsService = module.get<FilmsService>(FilmsService);

    jest.clearAllMocks();
  });

  describe('getFilms', () => {
    it('should return films', async () => {
      const mockResponse = {
        items: [],
      } as unknown as FilmsResponseDto;

      mockFilmsService.getFilms.mockResolvedValue(mockResponse);

      const result = await controller.getFilms();

      expect(result).toEqual(mockResponse);
      expect(filmsService.getFilms).toHaveBeenCalledTimes(1);
    });
  });

  describe('getFilmsById', () => {
    it('should return film schedule by id', async () => {
      const filmId = '123';

      const mockResponse = {
        items: [],
      } as unknown as ScheduleResponseDto;

      mockFilmsService.getFilmsSchedule.mockResolvedValue(mockResponse);

      const result = await controller.getFilmsById(filmId);

      expect(result).toEqual(mockResponse);
      expect(filmsService.getFilmsSchedule).toHaveBeenCalledWith(filmId);
      expect(filmsService.getFilmsSchedule).toHaveBeenCalledTimes(1);
    });
  });
});
