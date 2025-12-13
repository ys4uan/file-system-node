const fs = require('fs');
const path = require('path');
const FileType = require('file-type');
const mime = require('mime');

/**
 * 返回文件大小
 * @param {Number} statSize - 通过 fs.state 返回的文件大小
 * @return {String} 文件大小（例如：1KB、2MB、3GB）
 */
function getFileSize(statSize) {
  if (statSize < 1024) {
    return `${statSize} B`;
  } else if (statSize >= 1024 && statSize < 1024 * 1024) {
    return `${(statSize / 1024).toFixed(2)} KB`;
  } else if (statSize >= 1024 * 1024 && statSize < 1024 * 1024 * 1024) {
    return `${(statSize / (1024 * 1024)).toFixed(2)} MB`;
  } else if (statSize >= 1024 * 1024 * 1024 && statSize < 1024 * 1024 * 1024 * 1024) {
    return `${(statSize / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  } else {
    return `${(statSize / (1024 * 1024 * 1024 * 1024)).toFixed(2)} TB`;
  }
}

/**
 * 返回文件的拓展类型
 * @param {string} filePath - 文件路径
 * @param {number} [bytes=4100] - 读取前 N 字节（file-type 最多需要 4100）
 * @returns {Promise<{ext: string, mime: string} | null>}
 */
async function getFileExpansionType(filePath, bytes = 4100) {
  try {
    // 1. 读取文件头部（避免读整个大文件）
    const fd = await fs.promises.open(filePath, 'r');
    const buffer = Buffer.alloc(bytes);
    await fd.read(buffer, 0, bytes, 0);
    await fd.close();

    // 2. 优先用 file-type 检测二进制格式
    const fileType = await FileType.fromBuffer(buffer);
    if (fileType) {
      return fileType; // 如 { ext: 'png', mime: 'image/png' }
    }

    // 3. fallback: 用扩展名查 MIME
    const ext = path.extname(filePath).toLowerCase().replace('.', '');
    if (ext) {
      const mimeType = mime.getType(ext) || 'application/octet-stream';
      return { ext, mime: mimeType };
    }

    // 4. 完全无法识别
    return { ext: '', mime: 'application/octet-stream' };
  } catch (err) {
    console.warn(`File type detection failed for ${filePath}:`, err.message);
    return null;
  }
}


/**
 * 文件顺序（以 window 文件排序）
 * @param {{ name: string }[]} fileList - 文件列表
 */
function windowFileSort(fileList) {
  const startsWithAscii = (s) => s.length > 0 && s.charCodeAt(0) <= 127;

  return fileList.sort((a, b) => {
    const aIsAscii = startsWithAscii(a.name);
    const bIsAscii = startsWithAscii(b.name);

    if (aIsAscii !== bIsAscii) {
      return aIsAscii ? -1 : 1;
    }

    return a.name.localeCompare(b.name, undefined, {
      numeric: true,
      sensitivity: 'base'
    });
  });
}

/**
 * 接口返回格式的标准类型
 */
const standardResponse = {
  /**
   * @param {*} data - 数据体
   */
  success: function (data) {
    return { statusCode: 200, statusMessage: 'success', data };
  },

  /**
   * @param {*} data - 数据体
   */
  error: function (data) {
    return { statusCode: 500, statusMessage: 'error', data };
  },

  /**
   * @param {*} data - 数据体
   * @param {Number} statusCode - 状态码
   * @param {String} statusMessage - 状态声明
   */
  custom: function (data, statusCode, statusMessage) {
    return { statusCode, statusMessage, data };
  }
};

/**
 * 删除文件的基础方法
 * @param {String} filePath - 文件路径
 * @return {Promise} Promise对象
 */
function basicDelFile(filePath) {
  return new Promise((resolve, reject) => {
    try {
      const isDirectory = fs.statSync(filePath).isDirectory();

      if (isDirectory) {
        fs.rmdirSync(filePath);
      } else {
        fs.unlinkSync(filePath);
      }

      resolve();
    } catch (e) {
      reject(e);
    }
  });
}

/**
 * 复制|剪切文件的基础方法
 * @param {String} oldPath - 老的文件路由
 * @param {String} newPath - 新的文件路由
 * @param {0 | 1} [needDelOrigin] - 是否需要删除源文件（1：需要、0：不需要【默认为 0】）
 * @return {Promise} Promise对象
 */
function basicCopyFile(oldPath, newPath, needDelOrigin = 0) {
  return new Promise((resolve, reject) => {
    if (fs.existsSync(newPath)) {
      return reject({ message: '存在相同的文件、目录', filePath: oldPath });
    }

    fs.copyFile(oldPath, newPath, (err) => {
      if (err) {
        return reject(err);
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

        resolve();
      } catch (e) {
        reject(e);
      }
    })
  });
}

module.exports = {
  standardResponse,
  getFileExpansionType,
  getFileSize,
  windowFileSort,
  basicDelFile,
  basicCopyFile,
};
