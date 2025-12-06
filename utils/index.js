/**
 * 返回文件大小
 * @param {Number} statSize - 通过 fs.state 返回的文件大小
 * @return {String} 文件大小（例如：1KB、2MB、3GB）
 */
function getFileSize(statSize) {
  if (statSize < 1024) {
    return `${statSize}B`;
  } else if (statSize >= 1024 && statSize < 1024 * 1024) {
    return `${(statSize / 1024).toFixed(2)}KB`;
  } else if (statSize >= 1024 * 1024 && statSize < 1024 * 1024 * 1024) {
    return `${(statSize / (1024 * 1024)).toFixed(2)}MB`;
  } else if (statSize >= 1024 * 1024 * 1024 && statSize < 1024 * 1024 * 1024 * 1024) {
    return `${(statSize / (1024 * 1024 * 1024)).toFixed(2)}GB`;
  } else {
    return `${(statSize / (1024 * 1024 * 1024 * 1024)).toFixed(2)}TB`;
  }
}

module.exports = {
  getFileSize,
};
