import 'package:dio/dio.dart';
import 'package:shared_preferences/shared_preferences.dart';
import 'package:flutter_dotenv/flutter_dotenv.dart';

class ApiService {
  final Dio _dio = Dio(BaseOptions(
    baseUrl: dotenv.env['API_URL']!,
    connectTimeout: const Duration(seconds: 45),
    receiveTimeout: const Duration(seconds: 45),
  ));

  String _extractDioError(DioException e, String fallback) {
    final data = e.response?.data;
    if (data is Map && data['message'] != null) {
      return data['message'].toString();
    }
    switch (e.type) {
      case DioExceptionType.connectionTimeout:
      case DioExceptionType.sendTimeout:
      case DioExceptionType.receiveTimeout:
        return 'Server is taking too long to respond. Please try again in a moment.';
      case DioExceptionType.connectionError:
        return 'Unable to reach the server. Please check your internet connection.';
      case DioExceptionType.cancel:
        return 'Request was cancelled.';
      default:
        return fallback;
    }
  }

  ApiService() {
    _dio.interceptors.add(InterceptorsWrapper(
      onRequest: (options, handler) async {
        final prefs = await SharedPreferences.getInstance();
        final token = prefs.getString('auth_token');
        if (token != null) {
          options.headers['Authorization'] = 'Bearer $token';
        }
        return handler.next(options);
      },
    ));
  }

  // --- Generic Methods ---
  Future<dynamic> get(String path) async {
    final response = await _dio.get(path);
    return response.data;
  }

  Future<dynamic> post(String path, [dynamic data]) async {
    final response = await _dio.post(path, data: data);
    return response.data;
  }

  Future<dynamic> put(String path, [dynamic data]) async {
    final response = await _dio.put(path, data: data);
    return response.data;
  }

  Future<dynamic> delete(String path) async {
    final response = await _dio.delete(path);
    return response.data;
  }

  // --- Auth ---
  Future<Map<String, dynamic>> login(String loginId, String password) async {
    try {
      final response = await _dio.post('/login', data: {
        'loginId': loginId,
        'password': password,
      });
      return response.data;
    } on DioException catch (e) {
      throw _extractDioError(e, 'Invalid email/phone or password.');
    }
  }

  Future<void> changePassword(String newPassword, [String? currentPassword]) async {
    try {
      await _dio.post('/change-password', data: {
        'newPassword': newPassword,
        if (currentPassword != null) 'currentPassword': currentPassword,
      });
    } on DioException catch (e) {
      throw _extractDioError(e, 'Failed to change password');
    }
  }

  Future<void> forgotPassword(String email, {String? resetBaseUrl}) async {
    try {
      await _dio.post('/forgot-password', data: {
        'email': email,
        if (resetBaseUrl != null && resetBaseUrl.isNotEmpty) 'resetBaseUrl': resetBaseUrl,
      });
    } on DioException catch (e) {
      throw _extractDioError(e, 'Failed to send reset link');
    }
  }

  Future<void> resetPassword({
    required String token,
    required String newPassword,
  }) async {
    try {
      await _dio.post('/reset-password', data: {
        'token': token,
        'newPassword': newPassword,
      });
    } on DioException catch (e) {
      throw _extractDioError(e, 'Failed to reset password');
    }
  }

  // --- Profile ---
  Future<Map<String, dynamic>> getProfile() async {
    try {
      final response = await _dio.get('/profile');
      return response.data;
    } on DioException catch (e) {
      throw _extractDioError(e, 'Failed to load profile');
    }
  }

  // --- Attendance ---
  Future<List<dynamic>> getAttendance() async {
    try {
      final response = await _dio.get('/attendance');
      return response.data;
    } on DioException catch (e) {
      throw _extractDioError(e, 'Failed to load attendance');
    }
  }

  // --- Plans ---
  Future<List<dynamic>> getPlans() async {
    try {
      final response = await _dio.get('/plans');
      return response.data;
    } on DioException catch (e) {
      throw _extractDioError(e, 'Failed to load plans');
    }
  }

  Future<Map<String, dynamic>> purchasePlan(String planId) async {
    try {
      final response = await _dio.post('/purchase-plan', data: {'planId': planId});
      return response.data;
    } on DioException catch (e) {
      throw _extractDioError(e, 'Failed to purchase plan');
    }
  }

  // --- Support ---
  Future<List<dynamic>> getSupportMessages() async {
    try {
      final response = await _dio.get('/support');
      return response.data;
    } on DioException catch (e) {
      throw _extractDioError(e, 'Failed to load support messages');
    }
  }

  Future<Map<String, dynamic>> sendSupportMessage(String message) async {
    try {
      final response = await _dio.post('/support', data: {'message': message});
      return response.data;
    } on DioException catch (e) {
      throw _extractDioError(e, 'Failed to send message');
    }
  }

  Future<void> markSupportMessagesRead() async {
    try {
      await _dio.put('/support/read');
    } on DioException catch (e) {
      throw _extractDioError(e, 'Failed to mark messages as read');
    }
  }
}
