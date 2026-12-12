import { parseLot, type ESPPLot, type ESPPLotRecord, type NewESPPLot } from '@fife/core';

import { request } from '@/api/request';
import { formatDateYYYYMMDD } from '@/format/date';

async function list(): Promise<ESPPLot[]> {
    const response = await request('GET', '/user/espp-lot');
    const records = (await response.json()) as ESPPLotRecord[];

    return records.map(parseLot);
}

async function create(lot: NewESPPLot): Promise<void> {
    await request('POST', '/espp/lot', {
        ...lot,
        grantDate: formatDateYYYYMMDD(lot.grantDate),
        purchaseDate: formatDateYYYYMMDD(lot.purchaseDate),
    });
}

async function remove(lotId: string): Promise<void> {
    await request('DELETE', `/espp/lot/${lotId}`);
}

export { list, create, remove };
