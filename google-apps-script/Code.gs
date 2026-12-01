/**
 * Google Apps Script - Dong bo Don hang, Lien he & Cap nhat Trang thai len Google Sheets
 *
 * HUONG DAN CAP NHAT KHI SUA CODE:
 * 1. Mo Google Sheet -> Tien ich mo rong (Extensions) -> Apps Script
 * 2. Xoa sach code cu (Ctrl+A -> Delete), dan toan bo doan ma nay vao -> Luu (Ctrl+S)
 * 3. Chon "Trien khai" (Deploy) -> "Quan ly cac ban trien khai" (Manage deployments)
 *    -> Bam bieu tuong cay but (Chinh sua / Edit) -> muc Phien ban (Version) chon "Phien ban moi" (New version)
 *    -> Bam "Trien khai" (Deploy). (Giu nguyen link URL cu, khong can doi URL trong Admin!)
 */

function doPost(e) {
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet();
    if (!ss) {
      return jsonResponse({
        ok: false,
        error: 'Khong tim thay Google Sheet. Hay mo Apps Script tu menu Tien ich mo rong ben trong file Google Sheet.'
      });
    }

    var data = {};
    if (e && e.postData && e.postData.contents) {
      try {
        data = JSON.parse(e.postData.contents);
      } catch (parseErr) {
        return jsonResponse({ ok: false, error: 'Du lieu JSON khong hop le: ' + parseErr.toString() });
      }
    }

    var type = data.type || 'order';

    // 1. Cap nhat trang thai lien he (ghi de o cot Trang thai theo Ma lien he)
    if (type === 'contact_status') {
      var contactSheetSt = ss.getSheetByName('LienHe');
      if (!contactSheetSt) {
        return jsonResponse({ ok: false, error: 'Chua co sheet LienHe' });
      }
      var updatedCt = updateCellByCode(contactSheetSt, 2, data.id, 8, data.status || 'Đã xử lý');
      return jsonResponse({
        ok: updatedCt,
        sheet: 'LienHe',
        message: updatedCt
          ? 'Đã cập nhật trạng thái liên hệ ' + data.id + ' -> ' + data.status
          : 'Không tìm thấy mã liên hệ ' + data.id + ' trên sheet LienHe'
      });
    }

    // 2. Them moi (hoac cap nhat) lien he
    if (type === 'contact') {
      var contactSheet = getOrCreateSheet(ss, 'LienHe', [
        'Thời gian',
        'Mã liên hệ',
        'Họ tên',
        'Số điện thoại',
        'Email',
        'Chủ đề',
        'Nội dung',
        'Trạng thái'
      ]);

      if (data.id && updateCellByCode(contactSheet, 2, data.id, 8, data.status || 'Mới')) {
        return jsonResponse({ ok: true, sheet: 'LienHe', message: 'Đã cập nhật liên hệ trên Google Sheet' });
      }

      contactSheet.appendRow([
        data.createdAt || new Date().toLocaleString('vi-VN'),
        data.id || '',
        data.name || '',
        data.phone ? "'" + data.phone : '',
        data.email || '',
        data.subject || '',
        data.message || '',
        data.status || 'Mới'
      ]);

      return jsonResponse({ ok: true, sheet: 'LienHe', message: 'Đã ghi nhận liên hệ vào Google Sheet' });
    }

    // 3. Cap nhat trang thai don hang (ghi de cot 16 'Trạng thái' theo cot 2 'Mã đơn hàng')
    if (type === 'order_status') {
      var orderSheetSt = ss.getSheetByName('DonHang');
      if (orderSheetSt && data.orderCode) {
        var found = updateCellByCode(orderSheetSt, 2, data.orderCode, 16, data.status || 'Chờ xác nhận');
        if (found) {
          return jsonResponse({
            ok: true,
            sheet: 'DonHang',
            orderCode: data.orderCode,
            message: 'Đã ghi đè trạng thái đơn ' + data.orderCode + ' -> ' + data.status
          });
        }
      }
      // Neu chua co don nay tren Sheet va payload co du thong tin don -> tu dong them moi luon
      if (!data.items) {
        return jsonResponse({
          ok: false,
          error: 'Không tìm thấy mã đơn ' + (data.orderCode || '') + ' trên sheet DonHang'
        });
      }
    }

    // 4. Them moi don hang (neu trung Ma don hang thi ghi de cot Trang thai, khong tao dong trung)
    var orderSheet = getOrCreateSheet(ss, 'DonHang', [
      'Thời gian đặt',
      'Mã đơn hàng',
      'Khách hàng',
      'Số điện thoại',
      'Email',
      'Địa chỉ giao hàng',
      'Chi tiết sản phẩm',
      'Tổng số lượng',
      'Tạm tính (VNĐ)',
      'Giảm giá (VNĐ)',
      'Phí ship (VNĐ)',
      'Tổng thanh toán (VNĐ)',
      'Phương thức thanh toán',
      'Xuất hóa đơn VAT',
      'Ghi chú',
      'Trạng thái'
    ]);

    if (data.orderCode && updateCellByCode(orderSheet, 2, data.orderCode, 16, data.status || 'Chờ xác nhận')) {
      return jsonResponse({
        ok: true,
        sheet: 'DonHang',
        orderCode: data.orderCode,
        message: 'Đã cập nhật trạng thái đơn ' + data.orderCode + ' trên Google Sheet'
      });
    }

    var itemsSummary = '';
    var totalQty = 0;
    if (Array.isArray(data.items)) {
      itemsSummary = data.items
        .map(function (item) {
          var q = Number(item.quantity || 0);
          totalQty += q;
          return (
            '[' +
            (item.sku || '') +
            '] ' +
            (item.name || '') +
            ' x' +
            q +
            ' (' +
            Number(item.price || 0).toLocaleString('vi-VN') +
            'đ)'
          );
        })
        .join('\n');
    }

    var vatInfo = data.needInvoice
      ? 'Có - ' + (data.companyName || '') + ' (MST: ' + (data.taxCode || '') + ')'
      : 'Không';

    orderSheet.appendRow([
      data.createdAt || new Date().toLocaleString('vi-VN'),
      data.orderCode || '',
      data.customerName || '',
      data.customerPhone ? "'" + data.customerPhone : '',
      data.customerEmail || '',
      data.shippingAddress || '',
      itemsSummary,
      totalQty,
      Number(data.subtotal || 0),
      Number(data.discount || 0),
      Number(data.shippingFee || 0),
      Number(data.total || 0),
      data.paymentMethod || 'COD',
      vatInfo,
      data.note || '',
      data.status || 'Chờ xác nhận'
    ]);

    return jsonResponse({ ok: true, sheet: 'DonHang', orderCode: data.orderCode || '' });
  } catch (err) {
    return jsonResponse({ ok: false, error: err.toString() });
  }
}

function doGet() {
  return jsonResponse({
    ok: true,
    service: 'VPP Huyen Trang - Google Sheets Order Webhook',
    status: 'ready'
  });
}

function updateCellByCode(sheet, codeColIndex, codeValue, targetColIndex, newValue) {
  if (!codeValue) return false;
  var lastRow = sheet.getLastRow();
  if (lastRow < 2) return false;
  var codes = sheet.getRange(2, codeColIndex, lastRow - 1, 1).getValues();
  var target = String(codeValue).trim();
  for (var i = codes.length - 1; i >= 0; i--) {
    if (String(codes[i][0]).trim() === target) {
      sheet.getRange(i + 2, targetColIndex).setValue(newValue);
      return true;
    }
  }
  return false;
}

function getOrCreateSheet(ss, sheetName, headers) {
  var sheet = ss.getSheetByName(sheetName);
  if (!sheet) {
    sheet = ss.insertSheet(sheetName);
    sheet.appendRow(headers);
    var headerRange = sheet.getRange(1, 1, 1, headers.length);
    headerRange.setFontWeight('bold');
    headerRange.setBackground('#D31B22');
    headerRange.setFontColor('#FFFFFF');
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}
