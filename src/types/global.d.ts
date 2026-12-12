import type { GroupPublisherAPI } from '@shared/types';

declare global {
  interface Window {
    groupPublisherAPI?: GroupPublisherAPI;
  }
}

export {};
