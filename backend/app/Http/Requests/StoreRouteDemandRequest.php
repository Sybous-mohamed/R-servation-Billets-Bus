<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreRouteDemandRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'origin_city' => [
                'required',
                'string',
                'min:2',
                'max:120',
            ],

            'destination_city' => [
                'required',
                'string',
                'min:2',
                'max:120',
            ],

            'requested_for_date' => [
                'nullable',
                'required_with:requested_for_time',
                'date_format:Y-m-d',
                'after_or_equal:today',
            ],

            'requested_for_time' => [
                'nullable',
                'date_format:H:i',
            ],

            'request_type' => [
                'required',
                Rule::in([
                    'new_route',
                    'no_departure',
                ]),
            ],
        ];
    }
}
