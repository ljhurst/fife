import Alpine from 'alpinejs';

import type { XData } from '@/ui/x-data';

type ESPPSalesTableXData = XData<{}, {}>;

function esppSalesTableXData(): ESPPSalesTableXData {
    return {
        data: {},
        methods: {},
    };
}

Alpine.data('esppSalesTableXData', esppSalesTableXData);
