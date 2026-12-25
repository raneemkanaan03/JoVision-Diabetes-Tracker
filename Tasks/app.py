
from flask import Flask, request, jsonify
import numpy as np

app = Flask(__name__)


@app.route('/assess', methods=['POST'])
def assess():

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({'error': 'Invalid JSON data'}), 400

    readings = data.get('readings')

    if not isinstance(readings, list) or len(readings) == 0:
        return jsonify({'error': 'Readings list is required'}), 400

    if any(
        isinstance(value, bool) or
        not isinstance(value, (int, float)) or
        not np.isfinite(value)
        for value in readings
    ):
        return jsonify({'error': 'Readings must be valid numbers'}), 400

    if any(value < 20 or value > 600 for value in readings):
        return jsonify({'error': 'Readings must be between 20 and 600'}), 400

    mean = float(np.mean(readings))
    std = float(np.std(readings))

    high_count = sum(value > 180 for value in readings)
    low_count = sum(value < 70 for value in readings)

    high_percentage = (high_count / len(readings)) * 100
    low_percentage = (low_count / len(readings)) * 100

    if high_percentage >= 30 or low_percentage >= 20:
        risk = 'High'
        explanation = 'Many readings are outside the normal range.'
        recommendation = 'Consider consulting your doctor.'

    elif high_count > 0 or low_count > 0 or std >= 30:
        risk = 'Moderate'
        explanation = 'Some readings are outside the normal range or show variation.'
        recommendation = 'Keep tracking your readings and discuss unusual results with your doctor.'

    else:
        risk = 'Low'
        explanation = 'The recorded readings are within the selected normal range.'
        recommendation = 'Continue monitoring your readings.'

    return jsonify({
        'risk_level': risk,
        'mean': round(mean, 2),
        'standard_deviation': round(std, 2),
        'high_percentage': round(high_percentage, 2),
        'low_percentage': round(low_percentage, 2),
        'explanation': explanation,
        'recommendation': recommendation
    })


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5000, debug=True)
