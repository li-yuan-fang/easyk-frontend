import { useBackHandler } from '@vue-spark/back-handler'
import { Popup } from 'vant'
import { callInterceptor } from 'vant/es/utils'
import { watch } from 'vue'

let installed = false

/**
 * 对 Vant Popup 打补丁，让所有 Popup / Dialog 的显示/隐藏自动接入
 * @vue-spark/back-handler 的返回键栈。
 *
 * 注意：必须在任何 Popup 组件被渲染（即 app.mount()）之前调用，
 * 且只应调用一次。Popup 内部基于 Dialog 的情况会自动走同一份 patch。
 */
export function installVantBackHandler(): void {
    if (installed) {
        console.warn('[vant-back-handler] already installed, skip')
        return
    }
    installed = true

    // 变更 closeOnPopstate 默认值为 true
    Popup.props.closeOnPopstate = {
        type: Boolean,
        default: true,
    }

    // 在函数内解构，保证拿到的是 Vant 原始的 setup
    const { setup } = Popup

    Popup.setup = (props, ctx) => {
        const { emit } = ctx

        const close = () => {
            return new Promise<void>((resolve, reject) => {
                if (!props.show) return resolve()

                callInterceptor(props.beforeClose, {
                    done() {
                        emit('close')
                        emit('update:show', false)
                        resolve()
                    },
                    canceled() {
                        reject(new Error('canceled'))
                    }
                })
            })
        }

        const { push, remove } = useBackHandler(
            () => props.show,
            // closeOnPopstate 用于控制是否响应返回键
            () => !!props.closeOnPopstate && close(),
        )

        watch(
            () => props.show,
            (value) => (value ? push() : remove()),
            { immediate: true, flush: 'sync' },
        )

        return setup!(props, ctx)
    }
}