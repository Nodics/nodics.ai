/*
    Nodics - Enterprice Micro-Services Management Framework

    Copyright (c) 2026 Nodics All rights reserved.

    This software is governed by the Nodics Source-Available Commercial License.
    You may use, copy, modify, deploy, or distribute it only as permitted by the
    root LICENSE file or a separate written agreement with Nodics.

 */
/**
 * @module circa.ewaste/data/sample-v001/media-intake/headers/circaPendingMediaUseHeader
 * @description Offer missing Media uses for explicit Staged intake without replacing an owner decision.
 * @owner circa.ewaste
 * @layer data
 * @override Keep the consuming owner, placement and Enterprise exact. Never grant rights through Sample import.
 * @lifecycle REFERENCE
 * @destination WCMS_STAGED
 */
module.exports = {
  media: {
    circaPendingMediaUseData: {
      options: {
        enabled: true, schemaName: 'mediaReference', operation: 'saveAll',
        insertOnly: true, dataFilePrefix: 'circaPendingMediaUseData'
      },
      query: { code: '$code' }
    }
  }
};
