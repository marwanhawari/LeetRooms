export interface DiscoverableRoom {
    roomId: string;
    name: string | null;
    playerCount: number;
    createdAt: string;
    duration: number | null;
}
