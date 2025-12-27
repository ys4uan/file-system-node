const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');
const utils = require('../utils/index.js');

router.use(express.json());

// 打开文件系统根目录 path
// let basePath = '/';
// if (process.env.OS === 'Windows_NT') {
//   basePath = 'D:\\MyFiles\\node-resources';
// } else if (process.env.OS === 'Darwin') {
//   // TODO: 如何需要运行在 macOS 上
//   basePath = '';
// }

// 需求分析：文件系统
//

// 目录相关
// 1.获取指定目录下的所有目录、文件信息
// 2.修改目录名称
// 3.移动目录
// 4.新增目录

// 文件相关
// 文件 - 通用
// 1.文件重命名
// 2.文件移动
// 3.文件复制
// 4.文件剪切

// 文件 - 文本（txt、docx、pdf 等）
// 文件 - 图片（png、jpg 等）
// 文件 - 音乐（mp3 等）
// 文件 - 视频（mp4 等）

router.get('/testNode', (req, res) => {
  const startsWithAscii = (s) => s.length > 0 && s.charCodeAt(0) <= 127;

  const testData = ['1', '2', '12', '100', 'Comic', 'Music', 'Novel', 'Video', '11.厉害了', '哈哈'].sort((a, b) => {
    const aIsAscii = startsWithAscii(a);
    const bIsAscii = startsWithAscii(b);

    if (aIsAscii !== bIsAscii) {
      return aIsAscii ? -1 : 1;
    }

    return a.localeCompare(b, undefined, {
      numeric: true,
      sensitivity: 'base'
    });
  });

  res.send(testData);
})

/**
 * 获取目录内所有文件的详细信息
 * @param {String} path - 文件路由
 */
router.post('/getDirDetails',  (req, res) => {
  const { path: filePath } = req.body;

  fs.readdir(filePath, (err, files) => {
    if (err) {
      return res.send(utils.standardResponse.error(err));
    }

    let dirList = [];
    let fileList = [];

    Promise.all(files.map(async (file) => {
      const curFilePath = path.join(filePath, file);
      const stats = fs.statSync(curFilePath);
      const fileInfo = {
        name: file,
        fullPath: curFilePath,
        basicPath: filePath,
        createTime: stats.birthtime
      }

      if (stats.isDirectory()) {
        const sonFileLength = fs.readdirSync(curFilePath).length;
        fileInfo.type = 'directory';
        fileInfo.sonCount = sonFileLength;

        dirList.push(fileInfo);
      } else {
        fileInfo.type = 'file';
        fileInfo.expansionType = await utils.getFileExpansionType(curFilePath);
        fileInfo.size = utils.getFileSize(stats.size);

        fileList.push(fileInfo);
      }
    })).then(() => {
      dirList = utils.windowFileSort(dirList);
      fileList = utils.windowFileSort(fileList);

      res.send(utils.standardResponse.success([...dirList, ...fileList]));
    }).catch(err => {
      res.send(utils.standardResponse.error(err));
    })
  })
})

/**
 * 创建目录
 * @param {String} path - 文件路径
 */
router.post('/createDir', (req, res) => {
  const { path: filePath } = req.body;

  fs.mkdir(filePath, (err) => {
    if (err) {
      return res.send(utils.standardResponse.error(err));
    }

    res.send(utils.standardResponse.success(null));
  })
})

/**
 * 修改文件、目录名称
 * @param {String} oldPath - 老的文件路由
 * @param {String} newPath - 新的文件路由
 */
router.post('/rename', (req, res) => {
  const { oldPath, newPath } = req.body;

  fs.rename(oldPath, newPath, (err) => {
    if (err) {
      return res.status(404).send(err);
    }

    res.send(utils.standardResponse.success(null));
  })
})

/**
 * 复制文件、目录
 * @param {String} oldPath - 老的文件路由
 * @param {String} newPath - 新的文件路由
 * @param {0 | 1} needDelOrigin - 是否需要删除源文件（1：需要、0：不需要【默认为 0】）
 */
router.post('/copyFile', (req, res) => {
  const { oldPath, newPath, needDelOrigin = 0 } = req.body;

  utils.basicCopyFile(oldPath, newPath, needDelOrigin).then(res => {
    res.send(utils.standardResponse.success(null));
  }).catch(err => {
    res.send(utils.standardResponse.error(err));
  })
})

/**
 * 批量复制文件、目录
 * @param {{ oldPath: string, newPath: string }[]} fileList - 文件列表
 * @param {0 | 1} needDelOrigin - 是否需要删除源文件（1：需要、0：不需要【默认为 0】）
 */
router.post('/batchCopyFiles', (req, res) => {
  const {
    fileList,
    needDelOrigin
  } = req.body;

  if (fileList instanceof Array) {
    for (const item of fileList) {
      if (
        typeof item === 'object'
        && (item.oldPath && typeof item.oldPath === 'string')
        && (item.newPath && typeof item.newPath === 'string')
      ) {
        return res.send(utils.standardResponse.error('fileList 内部有错误的参数类型'));
      }
    }

    Promise.all(fileList.map((file) => utils.basicCopyFile(file.oldPath, file.newPath, needDelOrigin))).then(_ => {
      res.send(utils.standardResponse.success(null));
    }).catch(err => {
      res.send(utils.standardResponse.error(err));
    })
  } else {
    res.send(utils.standardResponse.error('错误的参数类型'));
  }
})

/**
 * 删除文件、目录（不能使用 delete 方法，由于是传递的文件路径）
 * @param {String} path - 文件路径
 */
router.post('/deleteFile', (req, res) => {
  const { path: filePath } = req.body;

  utils.basicDelFile(filePath).then(res => {
    res.send(utils.standardResponse.success(res));
  }).catch(err => {
    res.send(utils.standardResponse.error(err));
  })
})

/**
 * 批量删除文件、目录
 * @param {Array<String>} pathList - 文件路径数组
 */
router.post('/batchDelFiles', (req, res) => {
  const { pathList } = req.body;

  if (pathList instanceof Array) {
    Promise.all(pathList.map(file => utils.basicDelFile(file))).then(_ => {
      res.send(utils.standardResponse.success(null));
    }).catch(err => {
      res.send(utils.standardResponse.error(err));
    });
  } else {
    res.send(utils.standardResponse.error('错误的参数类型'));
  }
})

module.exports = router;
