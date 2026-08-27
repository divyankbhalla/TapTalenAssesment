export class BloomFilter {
    private readonly bitArray: Uint8Array;
    private readonly size: number;
    private readonly hashCount: number;

    constructor(
        size: number = 9_600_000,
        hashCount: number = 7
    ) {
        this.size = size;
        this.hashCount = hashCount;

        this.bitArray = new Uint8Array(
            Math.ceil(size / 8)
        );
    }

    private hash(value: string, seed: number): number {
        let hash = seed;

        for (let i = 0; i < value.length; i++) {
            hash ^= value.charCodeAt(i);

            hash = Math.imul(
                hash,
                16777619
            );
        }

        return (hash >>> 0) % this.size;
    }

    private getIndexes(value: string): number[] {
        const indexes: number[] = [];

        for (let i = 0; i < this.hashCount; i++) {
            indexes.push(
                this.hash(
                    value,
                    2166136261 + i * 101
                )
            );
        }

        return indexes;
    }

    private setBit(index: number): void {
        const byteIndex = Math.floor(index / 8);
        const bitIndex = index % 8;

        this.bitArray[byteIndex] |=
        1 << bitIndex;
    }

    private getBit(index: number): boolean {
        const byteIndex = Math.floor(index / 8);
        const bitIndex = index % 8;

        return (
            (this.bitArray[byteIndex] &
            (1 << bitIndex)) !== 0
        );
    }

    add(value: string): void {
        const indexes = this.getIndexes(value);

        for (const index of indexes) {
            this.setBit(index);
        }
    }

    mightContain(value: string): boolean {
        const indexes = this.getIndexes(value);

        for (const index of indexes) {
            if (!this.getBit(index)) {
                return false;
            }
        }

        return true;
    }
}