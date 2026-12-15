import axios, { AxiosError } from "axios"
import type { BookList, BookListItem } from "./book_interfaces"
import { type UploadQuiry, type UploadSession } from "./uploader"
import type { ParsedVideo } from "./parsed_interfaces"

const host : string = '/api'

export {
    queryBookList,
    book,
    removeBook,
    rankBook,
    queryOutdatedList,
    reorderBook,
    replay,
    push,
    pause,
    random,
    seek,
    upload_apply,
    upload_quiry,
    upload_block,
    getPanel,
    updatePanel,
    PanelAction,
    setVolume,
    parseBiliShare,
}

enum PanelAction {
    //基础控制
    Volume = 'volume',
    Accompaniment = 'accompaniment',

    //歌词面板
    Intersect = 'intersect',
    Kana = 'kana',
    Translated = 'translated',
    Roma = 'roma',

    //歌词面板(数值部分)
    Offset = 'offset',
    Contrast = 'contrast',

    //二维码显示
    QRCode = 'qrcode',

    //公平模式
    AllowRemoteFairness = 'allow_remote_fairness',
    Fairness = 'fairness'
}

const queryBookList = () => {
    return new Promise<BookList>((resolve, reject) => {
        axios.get(`${host}/list`, {
            timeout: 5000
        }).then((resp) => resolve(<BookList> resp.data))
        .catch(() => reject('无法连接到服务器'))
    })
}

const book = (title : string, type : number, content : string) => {
    return new Promise<string>((resolve, reject) => {
        axios.post(`${host}/book`, {
            title,
            type,
            content
        }, {
            timeout: 5000
        }).then((resp) => resolve(resp.data['id']))
        .catch(() => reject('无法连接到服务器'))
    })
}

const rankBook = (id : string, rank : number = 0) => {
    return new Promise<void>((resolve, reject) => {
        axios.post(`${host}/rank`, {
            id,
            rank
        }, {
            timeout: 5000
        }).then(() => resolve())
        .catch((reason : AxiosError) => {
            switch (reason.status) {
                case 403:
                    reject('公平模式不允许顶歌/排序')
                    break
                case 422:
                    reject('无效请求')
                    break
                default:
                    reject(reason.response?.statusText || '无法连接到服务器')
                    break
            }
        })
    })
}

const removeBook = (id : string) => {
    return new Promise<void>((resolve, reject) => {
        axios.post(`${host}/remove`, {
            id
        }, {
            timeout: 5000
        }).then(() => resolve())
        .catch((reason : AxiosError) => {
            if (reason.status == 422) {
                reject('无效请求\n请尝试刷新页面')
            } else {
                reject(reason.response?.statusText || '无法连接到服务器')
            }
        })
    })
}

const queryOutdatedList = () => {
    return new Promise<BookList>((resolve, reject) => {
        axios.get(`${host}/outdated`, {
            timeout: 5000
        }).then((resp) => resolve(<BookList> resp.data))
        .catch(() => reject('无法连接到服务器'))
    })
}

const reorderBook = (id : string) => {
    return new Promise<string>((resolve, reject) => {
        axios.post(`${host}/reorder`, {
            id
        }, {
            timeout: 5000
        }).then((resp) => resolve(resp.data['id']))
        .catch((reason : AxiosError) => {
            if (reason.status == 422) {
                reject('无效请求\n请尝试刷新页面')
            } else {
                reject(reason.response?.statusText || '无法连接到服务器')
            }
        })
    })
}

const replay = () => {
    return new Promise<void>((resolve, reject) => {
        axios.get(`${host}/replay`, {
            timeout: 5000
        }).then(() => resolve())
        .catch(() => reject('无法连接到服务器'))
    })
}

const push = () => {
    return new Promise<void>((resolve, reject) => {
        axios.get(`${host}/push`, {
            timeout: 5000
        }).then(() => resolve())
        .catch(() => reject('无法连接到服务器'))
    })
}

const random = () => {
    return new Promise<void>((resolve, reject) => {
        axios.get(`${host}/random`, {
            timeout: 5000
        }).then(() => resolve())
        .catch(() => reject('无法连接到服务器'))
    })
}

const seek = (current : number) => {
    return new Promise<void>((resolve, reject) => {
        axios.post(`${host}/seek`, {
            current
        }, {
            timeout: 5000
        }).then(() => resolve())
        .catch(() => reject('无法连接到服务器'))
    })
}

const pause = () => {
    return new Promise<void>((resolve, reject) => {
        axios.get(`${host}/pause`, {
            timeout: 5000
        }).then(() => resolve())
        .catch(() => reject('无法连接到服务器'))
    })
}

const upload_quiry = () => {
    return new Promise<UploadQuiry>((resolve, reject) => {
        axios.get(`${host}/upload`, {
            timeout: 10000
        }).then((resp) => resolve(resp.data))
        .catch(() => reject('无法连接到服务器'))
    })
}

const upload_apply = (size : number, hash : string) => {
    return new Promise<UploadSession>((resolve, reject) => {
        axios.post(`${host}/upload`, {
            size,
            hash
        }, {
            timeout: 5000
        }).then((resp) => {
            resolve(<UploadSession> resp.data)
        }).catch((reason : AxiosError) => {
            if (reason.status == 413) {
                reject('视频文件过大')
            } else {
                reject(reason.response?.statusText || '无法连接到服务器')
            }
        })
    })
}

const upload_block = (index : number, data : string, hash : string, maxContentLength : number) => {
    return new Promise<boolean>((resolve, reject) => {
        axios.put(`${host}/upload`, data, {
            headers: {
                'Upload-Index': index,
                'Upload-Hash': hash,
                'Content-Type': 'text/plain'
            },
            timeout: 10000,
            maxContentLength
        }).then((resp) => resolve(resp.data['complete']))
        .catch(() => reject('无法连接到服务器'))
    })
}

const getPanel = () => {
    return new Promise<any>((resolve, reject) => {
        axios.get(`${host}/panel`, {
            timeout: 5000
        }).then((resp) => resolve(resp.data))
        .catch(() => reject('无法连接到服务器'))
    })
}

const updatePanel = (id : PanelAction, value : any) => {
    return new Promise<any>((resolve, reject) => {
        axios.post(`${host}/panel`, {
            id,
            value
        }, {
            timeout: 5000
        }).then((resp) => resolve(resp.data))
        .catch(() => reject('无法连接到服务器'))
    })
}

const setVolume = (value : number) => {
    return new Promise<number>((resolve, reject) => {
        axios.post(`${host}/volume`, {
            value
        }, {
            timeout: 5000
        }).then((resp) => resolve(resp.data.value))
        .catch(() => reject('无法连接到服务器'))
    })
}

const parseBiliShare = (shared : string) => {
    return new Promise<ParsedVideo>((resolve, reject) => {
        axios.post(`${host}/bili`, {
            shared
        }, {
            timeout: 5000
        }).then((resp) => resolve(resp.data))
        .catch((reason : AxiosError) => {
            if (reason.status == 406) {
                reject('无法解析分享链接')
            } else {
                reject('无法连接到服务器')
            }
        })
    })
}
