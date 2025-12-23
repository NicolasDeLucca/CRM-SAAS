import { EventEmitter } from 'events';

interface DomainEvent {
  eventType: string;
  timestamp: Date;
  data: any;
}

class EventBus {
  private static instance: EventBus;
  private eventEmitter: EventEmitter;

  private constructor() {
    this.eventEmitter = new EventEmitter();
    this.eventEmitter.setMaxListeners(50);
  }

  public static getInstance(): EventBus {
    if (!EventBus.instance) {
      EventBus.instance = new EventBus();
    }
    return EventBus.instance;
  }

  public emit(eventType: string, data: any): void {
    const event: DomainEvent = {
      eventType,
      timestamp: new Date(),
      data
    };
    
    console.log(`[EventBus] Emitting event: ${eventType}`, data);
    this.eventEmitter.emit(eventType, event);
  }

  public on(eventType: string, handler: (event: DomainEvent) => void | Promise<void>): void {
    console.log(`[EventBus] Registering handler for event: ${eventType}`);
    this.eventEmitter.on(eventType, async (event: DomainEvent) => {
      try {
        await handler(event);
      } catch (error) {
        console.error(`[EventBus] Error handling event ${eventType}:`, error);
      }
    });
  }

  public off(eventType: string, handler: (event: DomainEvent) => void | Promise<void>): void {
    this.eventEmitter.off(eventType, handler);
  }

  public removeAllListeners(eventType?: string): void {
    this.eventEmitter.removeAllListeners(eventType);
  }
}

export type { DomainEvent }
export { EventBus }

export const eventBus = EventBus.getInstance();