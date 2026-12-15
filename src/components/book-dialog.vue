<template>
    <div class="book-dialog-container">
        <van-dialog
            :show="modelValue"
            title="点歌"
            show-cancel-button
            confirm-button-text="点歌"
            :confirm-button-disabled="isFormInvalid()"
            @update:show="(e) => emit('update:modelValue', e)"
            @confirm="handleBook"
            @cancel="resetDialog"
        >
            <div class="form-scroll-wrapper">
            <!-- 通用表单 -->
            <van-field
                class="book-dialog-field"
                v-model="title"
                label="歌名"
                placeholder="请输入歌名"
                clearable
            />
            <van-field
                class="book-dialog-field"
                :model-value="getTypeText()"
                is-link
                readonly
                label="点歌方式"
                placeholder="请选择点歌方式"
                @click="type_shown = true"
            />

            <!-- 填写BV号 -->
            <van-field
                class="book-dialog-field"
                v-if="video_type == 1"
                v-model="BV_code"
                center
                clearable
                label="BV号"
                placeholder="请输入BV号"
            />
            <van-field
                class="book-dialog-field"
                v-if="video_type == 1"
                v-model="BV_P"
                type="digit"
                center
                label="分P"
                placeholder="请输入P数(选填)"
            />
            <van-field
                class="book-dialog-field"
                v-if="video_type == 1"
                v-model="BV_time"
                center
                label="开始时间"
                placeholder="秒数/HH:mm:ss(选填)"
            />
            <van-field
                class="book-dialog-field"
                v-if="video_type == 1"
                v-model="BV_shared"
                type="textarea"
                center
                clearable
                label="分享链接"
                placeholder="粘贴链接一键解析"
                :disabled="BV_parsing"
            >
                <template #button>
                    <van-button
                        v-if="BV_shared.length > 0"
                        size="small"
                        type="primary"
                        @click="handleBiliParse"
                        :loading="BV_parsing"
                    >
                        解析
                    </van-button>
                </template>
            </van-field>

            <!-- 上传视频 -->
            <van-uploader
                class="book-dialog-upload"
                v-if="video_type == 0"
                v-model="upload_files"
                accept="video/*"
                multiple
                max-count="1"
                :after-read="handleVideoRead"
            >
                <template #preview-cover="{ file }">
                    <div
                        class="preview-snapshot"
                        :style="preview_snapshot.length > 0 ? `background-image: url('${preview_snapshot}');` : ''"
                    />
                    <div class="preview-cover van-ellipsis">{{ file.name }}</div>
                </template>
            </van-uploader>
            </div>
        </van-dialog>
        <van-popup v-model:show="type_shown" round position="bottom">
            <van-cascader
                v-model="video_type_cascader"
                title="请选择点歌方式"
                :options="video_types"
                @close="type_shown = false"
                @finish="onSelected"
            />
        </van-popup>
        <van-overlay style="z-index: 3001;" :show="uploading">
            <div class="loading-wrapper">
                <div class="loading-block">
                    <van-circle
                        class="uploading-circle"
                        v-model:current-rate="uploading_current"
                        :rate="uploading_expert"
                        :stroke-width="60"
                        :color="gradientColor"
                        :text="uploading_expert.toFixed(0).padStart(2, '0')"
                    />
                    <text class="loading-text">视频上传中</text>
                </div>
            </div>
        </van-overlay>
    </div>
</template>

<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue';
import { showToast } from 'vant';
import { renderPreview } from '../common/video_preview';
import { book, parseBiliShare } from '../common/easyk_api';
import { uploadVideo } from '../common/uploader';
import { decodeTime, formatVideoTime } from '@/common/time_format';

const empty_regex = new RegExp(/^\s*$/)
const num_regex = new RegExp(/^\d+$/)
const bv_regex = new RegExp(/^(?:av\d+)|(?:BV[1-9A-HJ-NP-Za-km-z]+)$/)

const props = defineProps(['modelValue'])
const emit = defineEmits(['update:modelValue', 'loading', 'refresh'])

const video_type = ref<number>(0)
const video_type_cascader = ref<number>(0)
const type_shown = ref<boolean>(false)

const uploading = ref<boolean>(false)
const uploading_current = ref<number>(0)
const uploading_expert = ref<number>(0)

const preview_snapshot = ref<string>('')

const gradientColor = {
    '0%': '#3fecff',
    '100%': '#6149f6',
}

const video_types = [
    {
        text: '上传视频',
        value: 0
    },
    {
        text: 'bilibili',
        value: 1
    },
    {
        text: '投屏',
        value: 2
    }
]

const title = ref<string>('')

const BV_shared = ref<string>('')
const BV_parsing = ref<boolean>(false)
const BV_code = ref<string>('')
const BV_P = ref<string>('')
const BV_time = ref<string>('')

/**
 * 
    objectUrl   Blob Url
    content     内容(Base64)
 */
const upload_files = ref([])

const getTypeText = () => {
    for (let i = 0; i < video_types.length; i++) {
        if (video_type.value === video_types[i]?.value) return video_types[i]?.text || ''
    }
    return ''
}

const onSelected = (e : any) => {
    type_shown.value = false
    video_type.value = e['selectedOptions'][0].value
}

const handleVideoRead = (uploaded : any) => {
    renderPreview(uploaded['objectUrl']).then((picture) => preview_snapshot.value = picture)
}

const handleBiliParse = () => {
    if (!BV_shared.value || BV_shared.value.length == 0) return

    BV_parsing.value = true
    parseBiliShare(BV_shared.value).then((data) => {
        if (data.title && data.title.length > 0) title.value = data.title

        let params = data.params
        if (!params) return

        if (params.bv && params.bv.length > 0) BV_code.value = params.bv
        BV_P.value = (params.p > 1) ? params.p.toString() : ''
        BV_time.value = (params.start_time > 0) ? formatVideoTime(params.start_time) : ''
    }).catch((reason) => {
        showToast({
            icon: 'close',
            type: 'fail',
            zIndex: '3002',
            message: reason,
            closeOnClick: true,
            closeOnClickOverlay: true
        })
    }).finally(() => BV_parsing.value = false)
}

const resetDialog = () => {
    title.value = ''
    video_type.value = 0
    video_type_cascader.value = 0
    preview_snapshot.value = ''
    BV_code.value = ''
    BV_P.value = ''
    BV_time.value = ''
    BV_shared.value = ''
    BV_parsing.value = false
    upload_files.value = []
}

const handleBook = () => {
    if (title.value.length == 0 || title.value.match(empty_regex)) {
        showToast({
            icon: 'close',
            type: 'fail',
            zIndex: '3002',
            message: '歌名不能为空',
            closeOnClick: true,
            closeOnClickOverlay: true
        })

        return
    }

    emit('loading', true)

    const commitBook = (content : string) => {
        book(title.value, video_type.value, content)
        .then(() => {
            nextTick(() => {
                showToast({
                    icon: 'passed',
                    type: 'success',
                    zIndex: '3002',
                    message: '点歌成功',
                    closeOnClick: true,
                    closeOnClickOverlay: true
                })

                emit('refresh')
            })
        }).catch(() => {
            showToast({
                icon: 'close',
                type: 'fail',
                zIndex: '3002',
                message: '点歌失败',
                closeOnClick: true,
                closeOnClickOverlay: true
            })
        }).finally(() => {
            resetDialog()
            emit('loading', false)
        })
    }

    switch (video_type.value) {
        case 0:
            {
                if (upload_files.value.length == 0) {
                    showToast({
                        icon: 'close',
                        type: 'fail',
                        zIndex: '3002',
                        message: '请选择要上传的文件',
                        closeOnClick: true,
                        closeOnClickOverlay: true
                    })

                    emit('loading', false)
                    return
                }

                let file : any = upload_files.value[0]

                uploading.value = true
                uploading_current.value = 0
                uploading_expert.value = 0
                emit('loading', false)

                uploadVideo(file['content'], (p) => uploading_expert.value = Math.max(p * 100, uploading_expert.value))
                .then((id) => {
                    console.log(`上传成功 - ${id}`)

                    nextTick(() => {
                        emit('loading', true)
                        commitBook(id)
                    })
                }).catch((reason) => {
                    showToast({
                        icon: 'close',
                        type: 'fail',
                        zIndex: '3002',
                        message: reason,
                        closeOnClick: true,
                        closeOnClickOverlay: true
                    })
                    console.log(reason)

                    resetDialog()
                }).finally(() => uploading.value = false)
            }

            break
        case 1:
            if (BV_code.value.length == 0 || !BV_code.value.match(bv_regex)) {
                showToast({
                    icon: 'close',
                    type: 'fail',
                    zIndex: '3002',
                    message: '请输入有效的BV号',
                    closeOnClick: true,
                    closeOnClickOverlay: true
                })

                emit('loading', false)
                return
            }

            let params : Array<string> = []

            if (BV_time.value.length > 0) {
                try {
                    let time = decodeTime(BV_time.value)
                    params.push(`t=${time}`)
                } catch {
                    showToast({
                        icon: 'close',
                        type: 'fail',
                        zIndex: '3002',
                        message: '开始时间无效',
                        closeOnClick: true,
                        closeOnClickOverlay: true
                    })

                    emit('loading', false)
                    return
                }
            }

            if (BV_P.value.length > 0 && !BV_P.value.match(empty_regex)) {
                const invalidP = () => {
                    showToast({
                        icon: 'close',
                        type: 'fail',
                        zIndex: '3002',
                        message: '请输入有效的P数',
                        closeOnClick: true,
                        closeOnClickOverlay: true
                    })

                    emit('loading', false)
                }

                if (BV_P.value.match(num_regex)) {
                    let p : number = parseInt(BV_P.value)
                    if (Number.isNaN(p) || p <= 0) {
                        invalidP()
                        return
                    }

                    params.push(`p=${p}`)
                } else {
                    invalidP()
                    return
                }
            }

            let commit_bv = BV_code.value
            if (params.length > 0) commit_bv += `?${params.join('&')}`

            commitBook(commit_bv)
            break
        case 2:
            commitBook('')
            break
        default:
            resetDialog()
            emit('loading', false)
    }
}

const isFormInvalid = () : boolean => {
    if (title.value.length == 0 || title.value.match(empty_regex)) return true

    switch (video_type.value) {
        case 0:
            return upload_files.value.length == 0
        case 1:
            return (BV_code.value.length == 0 || !BV_code.value.match(bv_regex))
        case 2:
            return false
        default:
            return true
    }
}

onMounted(() => {
    resetDialog()
})

</script>

<style scoped>

.book-dialog-container {
    display: flex;
}

.book-dialog-field {
    margin: 0.5rem 0.2rem;
}

.van-dialog__content {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
}

.preview-cover {
    position: absolute;
    bottom: 0;
    box-sizing: border-box;
    width: 100%;
    padding: 4px;
    color: #fff;
    font-size: 12px;
    text-align: center;
    background: rgba(0, 0, 0, 0.3);
}

.preview-snapshot {
    width: 100%;
    height: 100%;
    background-color: #fff;
    background-repeat: no-repeat;
    background-position: center;
    background-size: cover;
}

.uploading-circle > div {
    font-size: 2.5rem;
    color: #303030;
}

.loading-text {
    color: #505050;
}

.book-dialog-upload {
    left: 50%;
    transform: translateX(-50%);
}

.form-scroll-wrapper {
    max-height: 60vh;
    overflow-y: auto;
    overflow-x: hidden;
    touch-action: pan-y;
    overscroll-behavior: contain;
    -webkit-overflow-scrolling: touch; 
}

</style>
