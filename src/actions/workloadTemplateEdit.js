/*
 * This file is part of KubeSphere Console.
 * Copyright (C) 2019 The KubeSphere Console Authors.
 *
 * KubeSphere Console is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * KubeSphere Console is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with KubeSphere Console.  If not, see <https://www.gnu.org/licenses/>.
 */

import { get, isEmpty } from 'lodash'
import { toJS } from 'mobx'
import { Modal } from 'components/Base'
import EditConfigTemplateModal from 'projects/components/Modals/ConfigTemplate'

export default {
  'workload.template.edit': {
    on({ store, detail, success, supportGpuSelect = false, ...props }) {
      const modal = Modal.open({
        onOk: data => {
          const customMode = get(data, 'spec.template.spec.customMode', {})

          if (!isEmpty(customMode)) {
            delete data.spec.template.spec.customMode
          }

          store.update(detail, data).then(() => {
            Modal.close(modal)
            success && success()
          })
        },
        store,
        module: store.module,
        detail: toJS(detail._originData),
        modal: EditConfigTemplateModal,
        supportGpuSelect,
        hideVolumeSetting: store.module === 'statefulsets',
        ...props,
      })
      return () => {
        if (!modal.parentNode) return
        props.onCancel && props.onCancel()
        Modal.close(modal)
      }
    },
  },
}
