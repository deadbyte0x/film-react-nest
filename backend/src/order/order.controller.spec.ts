import { Test, TestingModule } from '@nestjs/testing';
import { OrderController } from './order.controller';
import { OrderService } from './order.service';

describe('OrderController', () => {
  let orderController: OrderController;
  let orderService: OrderService;
  const orderDto = {
    email: '1',
    phone: '1',
    tickets: [],
  }

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [OrderController],
      providers: [OrderService],
    })
    .overrideProvider(OrderService)
    .useValue({
      createOrder: jest.fn()
    })
    .compile();

    orderController = module.get<OrderController>(OrderController);
    orderService = module.get<OrderService>(OrderService)
    
  });

  it('Create Order', () => {
    orderController.create(orderDto)
    expect(orderService.createOrder).toHaveBeenCalledWith(orderDto)
  });
});
