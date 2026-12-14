<template>
    <van-dialog
        v-model:show="props.modelValue"
        @update:show="handleShownUpdate"
        @confirm="handleConfirm"
        :close-on-popstate="allow_back()"
        :confirm-button-disabled="checkNickname()"
    >
        <van-field
            class="pass-nickname"
            v-model="nickname"
            label="昵称"
            placeholder="在这写你的ID(请不要留空)"
        />
        <van-field
            class="pass-nickname"
            v-model="passkey"
            label="授权码"
            placeholder="请输入授权码(选填)"
            type="password"
        />
    </van-dialog>
</template>

<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue';
import { showToast } from 'vant';
import { getCookie, setCookie } from '../common/cookies';
import * as EasyKState from '@/common/easyk_state';

const empty_regex = new RegExp(/^\s*$/)

const props = defineProps(['modelValue'])
const emit = defineEmits(['update:modelValue'])

const nickname = ref<string>('')
const passkey = ref<string>('')

const checkNickname = () : boolean => nickname.value.length == 0 || (nickname.value.match(empty_regex) != null)

const allow_back = () : boolean => {
    let cached = getCookie('name')
    if (!cached || cached.length == 0) return false

    return decodeURI(cached).match(empty_regex) == null
}

const handleShownUpdate = (value : boolean) => {
    emit('update:modelValue', value)
}

const handleConfirm = () => {
    if (checkNickname()) {
        showToast({
            icon: 'close',
            type: 'fail',
            zIndex: '3002',
            message: '昵称不能为空',
            closeOnClick: true,
            closeOnClickOverlay: true
        })

        nextTick(() => handleShownUpdate(true))
    } else {
        setCookie('name', encodeURI(nickname.value), 7)
        setCookie('key', passkey.value, 7)

        handleShownUpdate(false)
        EasyKState.reload()
    }
}

onMounted(() => {
    passkey.value = new URL(window.location.href).searchParams.get('pass') || getCookie('key') || ""
    setCookie('key', passkey.value, 7)

    nickname.value = decodeURI(getCookie('name') || "")
    if (nickname.value.match(empty_regex)) {
        // 需要填写
        handleShownUpdate(true)
    } else {
        // 不需要填写
        EasyKState.reload()
    }
})

</script>

<style>

.pass-nickname {
  margin: 1rem 1rem;
}

</style>
