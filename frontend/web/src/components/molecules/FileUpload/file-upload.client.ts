import Alpine from 'alpinejs';

import type { XData } from '@/ui/x-data';

type FileUploadXData = XData<{}, { onFileInputChange: (event: Event) => void }>;

function fileUploadXData(): FileUploadXData {
    return {
        data: {},
        methods: {
            onFileInputChange(this: FileUploadXData, event: Event): void {
                const target = event.target as HTMLInputElement;

                if (target.files && target.files[0] !== undefined) {
                    // @ts-expect-error TS2339
                    this.$dispatch('upload', target.files[0]);
                    // Without this, picking the same file again fires no change event.
                    target.value = '';
                }
            },
        },
    };
}

Alpine.data('fileUploadXData', fileUploadXData);
