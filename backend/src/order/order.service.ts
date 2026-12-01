import { randomUUID } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CreateOrderDto } from './dto/order.dto';
import { Repository } from '../repository/repository';

@Injectable()
export class OrderService {
  constructor(private readonly repository: Repository) {}

  async createOrder(dto: CreateOrderDto) {
    const seen = new Set<string>();

    for (const ticket of dto.tickets) {
      const key = `${ticket.film}|${ticket.session}|${ticket.row}:${ticket.seat}`;
      if (seen.has(key)) {
        throw new BadRequestException(
          `Место ${ticket.row}:${ticket.seat} указано в заказе дважды`,
        );
      }
      seen.add(key);
    }

    const bySession = new Map<
      string,
      { filmId: string; sessionId: string; keys: string[] }
    >();

    for (const ticket of dto.tickets) {
      const mapKey = `${ticket.film}|${ticket.session}`;
      const entry = bySession.get(mapKey) ?? {
        filmId: ticket.film,
        sessionId: ticket.session,
        keys: [],
      };
      entry.keys.push(`${ticket.row}:${ticket.seat}`);
      bySession.set(mapKey, entry);
    }

    for (const { filmId, sessionId, keys } of bySession.values()) {
      const session = await this.repository.findSession(filmId, sessionId);
      if (!session) {
        throw new NotFoundException('Фильм или сеанс не найден');
      }

      for (const key of keys) {
        const [row, seat] = key.split(':').map(Number);

        if (
          row < 1 ||
          row > session.rows ||
          seat < 1 ||
          seat > session.seats
        ) {
          throw new BadRequestException(`Места ${key} нет в зале`);
        }

        if (session.taken.includes(key)) {
          throw new ConflictException(`Место ${key} уже занято`);
        }
      }
    }

    const ok = await this.repository.takeSeatsAtomic([...bySession.values()]);
    if (!ok) {
      throw new ConflictException('Одно из выбранных мест уже занято');
    }

    const items = dto.tickets.map((ticket) => ({
      ...ticket,
      id: randomUUID(),
    }));

    return { total: items.length, items };
  }
}