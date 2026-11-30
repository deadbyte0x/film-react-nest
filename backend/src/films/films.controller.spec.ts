import { Test, TestingModule } from '@nestjs/testing';
import { FilmsController } from './films.controller';
import { FilmsService } from './films.service';

describe('FilmsController', () => {
  let filmsController: FilmsController;
  let filmsService: FilmsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [FilmsController],
      providers: [FilmsService],
    })
      .overrideProvider(FilmsService)
      .useValue({
        getFilms: jest.fn(),
        getFilmsSchedule: jest.fn(),
      })
      .compile();

    filmsController = module.get<FilmsController>(FilmsController);
    filmsService = module.get<FilmsService>(FilmsService);
  });

  it('getAllFilms', () => {
    filmsController.getFilms();
    expect(filmsService.getFilms).toHaveBeenCalled();
  });
  it('getFilmById', () => {
    filmsController.getFilmsById('1');
    expect(filmsService.getFilmsSchedule).toHaveBeenCalledWith('1');
  });
});
