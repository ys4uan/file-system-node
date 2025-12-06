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

router.get('/testCors', (req, res) => {
  res.send('cors success');
})

/**
 * 获取目录内所有文件的详细信息
 * @param {String} path - 文件路由
 */
router.post('/getDirDetails', (req, res) => {
  const { path: filePath } = req.body;

  res.setHeader('Access-Control-Allow-Origin', '*');

  fs.readdir(filePath, (err, files) => {
    if (err) {
      return res.status(404).send({ error: err });
    }

    const dirList = [];
    const fileList = [];
    files.forEach(file => {
      const stats = fs.statSync(path.join(filePath, file));
      const fileInfo = {
        name: file,
        fullPath: path.join(filePath, file),
        createTime: stats.birthtime
      }

      if (stats.isDirectory()) {
        const sonFileLength = fs.readdirSync(path.join(filePath, file)).length;
        fileInfo.type = 'directory';
        fileInfo.sonCount = sonFileLength;

        dirList.push(fileInfo);
      } else {
        fileInfo.type = 'file';
        fileInfo.size = utils.getFileSize(stats.size);

        fileList.push(fileInfo);
      }
    })

    res.send({
      statusCode: 200,
      statusMessage: '？？？？？？',
      data: [...dirList, ...fileList],
    });

    // res.send([...dirList, ...fileList]);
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
      return res.status(404).send({ error: err });
    }

    res.send('success');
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

    res.send('success');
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

  if (fs.existsSync(newPath)) {
    return res.status(404).send('存在相同的文件、目录');
  }

  fs.copyFile(oldPath, newPath, (err) => {
    if (err) {
      return res.status(404).send(err);
    }

    try {
      if (needDelOrigin === 1) {
        const isDirectory = fs.statSync(oldPath).isDirectory();

        if (isDirectory) {
          fs.rmdirSync(oldPath);
        } else {
          fs.unlinkSync(oldPath);
        }
      }

      res.send('success');
    } catch (e) {
      return res.status(404).send(e);
    }
  })
})

/**
 * 删除文件、目录（不能使用 delete 方法，由于是传递的文件路劲）
 * @param {String} path - 文件路径
 */
router.post('/deleteFile', (req, res) => {
  const { path: filePath } = req.body;

  try {
    const isDirectory = fs.statSync(filePath).isDirectory();

    if (isDirectory) {
      fs.rmdirSync(filePath);
    } else {
      fs.unlinkSync(filePath);
    }

    res.send('success');
  } catch (e) {
    res.status(404).send(e);
  }
})

module.exports = router;
