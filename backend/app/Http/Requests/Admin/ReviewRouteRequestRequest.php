<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ReviewRouteRequestRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'status' => [
                'required',
                Rule::in([
                    'reviewing',
                    'accepted',
                    'rejected',
                ]),
            ],

            'fulfilled_route_id' => [
                'nullable',
                'integer',
                'prohibited_unless:status,accepted',
                Rule::exists('routes', 'id')
                    ->where('is_active', true),
            ],
        ];
    }
}
